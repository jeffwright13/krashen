import { DEFAULT_MODELS } from './config.js';

// Previously max_tokens was hardcoded to 2048 on the Claude path (and left
// unset entirely for OpenAI/Google), which silently truncated any request for
// content longer than ~1400-1600 words regardless of what the user asked for.
// These constants convert a requested word count into an output-token budget
// with headroom for the words-per-token ratio of non-English prose, a title
// line, and formatting — with a 2048 minimum for requests that don't specify a
// target (e.g. Define lookups) or fall below it.
//
// Reasoning models count their hidden reasoning against the same limit, so every
// request also gets a fixed allowance for that on top of its writing share. Only
// tokens actually used are billed.
const MIN_WRITING_TOKENS = 2048;
const MAX_WRITING_TOKENS = 8192;
const REASONING_TOKEN_ALLOWANCE = 4096;
const WORDS_TO_TOKENS_RATIO = 2.2;
const TOKEN_BUDGET_OVERHEAD = 300;

function estimateMaxTokens(targetWordCount) {
  if (typeof targetWordCount !== 'number' || !Number.isFinite(targetWordCount)) {
    return MIN_WRITING_TOKENS + REASONING_TOKEN_ALLOWANCE;
  }
  const estimated = Math.round(targetWordCount * WORDS_TO_TOKENS_RATIO) + TOKEN_BUDGET_OVERHEAD;
  const writingTokens = Math.min(MAX_WRITING_TOKENS, Math.max(MIN_WRITING_TOKENS, estimated));
  return writingTokens + REASONING_TOKEN_ALLOWANCE;
}

// Every provider function returns one of these. The providers' normal stop reasons are
// passed as `stoppedNormally`, so an unfamiliar or new reason counts as cut off
// instead of passing silently as complete.
//   text             the reply, possibly partial or ''
//   status           'complete' | 'truncated' (text, but cut off) | 'empty' (no text)
//   hitTokenLimit    the output-token allowance ran out
//   reasoningTokens  tokens spent on hidden reasoning; 0 if the provider doesn't say
function buildReply({ text, stoppedNormally, hitTokenLimit, reasoningTokens }) {
  const replyText = text ?? '';
  let status = 'complete';
  if (!replyText.trim())     status = 'empty';
  else if (!stoppedNormally) status = 'truncated';
  return { text: replyText, status, hitTokenLimit, reasoningTokens: reasoningTokens ?? 0 };
}

// A missing reason is treated as normal: there is nothing to warn about.
function isNormalStop(reason, normalReasons) {
  return reason == null || normalReasons.includes(reason);
}

export function emptyReplyMessage({ hitTokenLimit, reasoningTokens }) {
  if (hitTokenLimit && reasoningTokens > 0) {
    return 'The model used up its output allowance on hidden reasoning before writing anything. Please try again.';
  }
  return 'The model returned an empty reply. Please try again.';
}

function parseClaudeReply(data) {
  const reason = data.stop_reason;
  return buildReply({
    text: (data.content ?? []).filter(block => block.type === 'text').map(block => block.text).join(''),
    stoppedNormally: isNormalStop(reason, ['end_turn', 'stop_sequence']),
    hitTokenLimit: reason === 'max_tokens',
  });
}

function parseOpenAIReply(data) {
  const choice = data.choices?.[0];
  const reason = choice?.finish_reason;
  return buildReply({
    text: choice?.message?.content,
    stoppedNormally: isNormalStop(reason, ['stop']),
    hitTokenLimit: reason === 'length',
    reasoningTokens: data.usage?.completion_tokens_details?.reasoning_tokens,
  });
}

function parseGoogleReply(data) {
  const candidate = data.candidates?.[0];
  const reason    = candidate?.finishReason;
  return buildReply({
    text: (candidate?.content?.parts ?? []).filter(part => !part.thought).map(part => part.text ?? '').join(''),
    stoppedNormally: isNormalStop(reason, ['STOP']),
    hitTokenLimit: reason === 'MAX_TOKENS',
    reasoningTokens: data.usageMetadata?.thoughtsTokenCount,
  });
}

async function callClaude(prompts, apiKey, model, temperature, targetWordCount) {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model,
      max_tokens: estimateMaxTokens(targetWordCount),
      system: prompts.system,
      messages: [{ role: 'user', content: prompts.user }],
      ...(temperature !== undefined && { temperature }),
    }),
  });
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err?.error?.message ?? `Claude API error ${response.status}`);
  }
  return parseClaudeReply(await response.json());
}

// Reasoning models such as gpt-6-luna reject any temperature other than the default
// (1). Rather than guessing which models those are from their names, send the
// requested temperature, and if OpenAI rejects it, retry once without it and remember
// the model for the rest of the page session so later calls skip the failed request.
const openAIModelsRejectingTemperature = new Set();

function isTemperatureRejection(err) {
  const { param, message = '' } = err?.error ?? {};
  return param === 'temperature' || message.includes("'temperature'");
}

async function postOpenAIChat(prompts, apiKey, model, temperature, targetWordCount) {
  return fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model,
      max_completion_tokens: estimateMaxTokens(targetWordCount),
      messages: [
        { role: 'system', content: prompts.system },
        { role: 'user',   content: prompts.user },
      ],
      ...(temperature !== undefined && { temperature }),
    }),
  });
}

async function callOpenAI(prompts, apiKey, model, temperature, targetWordCount) {
  const effectiveTemperature = openAIModelsRejectingTemperature.has(model) ? undefined : temperature;
  let response = await postOpenAIChat(prompts, apiKey, model, effectiveTemperature, targetWordCount);
  if (!response.ok) {
    let err = await response.json().catch(() => ({}));
    if (effectiveTemperature !== undefined && isTemperatureRejection(err)) {
      openAIModelsRejectingTemperature.add(model);
      response = await postOpenAIChat(prompts, apiKey, model, undefined, targetWordCount);
      if (response.ok) return parseOpenAIReply(await response.json());
      err = await response.json().catch(() => ({}));
    }
    throw new Error(err?.error?.message ?? `OpenAI API error ${response.status}`);
  }
  return parseOpenAIReply(await response.json());
}

async function callGoogle(prompts, apiKey, model, temperature, targetWordCount) {
  const url =
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: prompts.system }] },
      contents: [{ role: 'user', parts: [{ text: prompts.user }] }],
      generationConfig: {
        maxOutputTokens: estimateMaxTokens(targetWordCount),
        ...(temperature !== undefined && { temperature }),
      },
    }),
  });
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err?.error?.message ?? `Google API error ${response.status}`);
  }
  return parseGoogleReply(await response.json());
}

// Resolves to { text, status, hitTokenLimit, reasoningTokens }; see buildReply().
export async function generateContent(prompts, provider, apiKey, model, temperature, targetWordCount) {
  switch (provider) {
    case 'claude': return callClaude(prompts, apiKey, model ?? DEFAULT_MODELS.claude, temperature, targetWordCount);
    case 'openai': return callOpenAI(prompts, apiKey, model ?? DEFAULT_MODELS.openai, temperature, targetWordCount);
    case 'google': return callGoogle(prompts, apiKey, model ?? DEFAULT_MODELS.google, temperature, targetWordCount);
    default: throw new Error(`Unknown provider: "${provider}"`);
  }
}

export async function testApiKey(provider, apiKey) {
  if (!apiKey) throw new Error('No API key entered');
  switch (provider) {
    case 'claude': {
      const r = await fetch('https://api.anthropic.com/v1/models', {
        headers: { 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' },
      });
      if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error(e?.error?.message ?? `Error ${r.status}`); }
      break;
    }
    case 'openai': {
      const r = await fetch('https://api.openai.com/v1/models', {
        headers: { 'Authorization': `Bearer ${apiKey}` },
      });
      if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error(e?.error?.message ?? `Error ${r.status}`); }
      break;
    }
    case 'google': {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
      if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error(e?.error?.message ?? `Error ${r.status}`); }
      break;
    }
    default: throw new Error(`Unknown provider: "${provider}"`);
  }
}
