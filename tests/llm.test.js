import { describe, it, expect, vi, beforeEach } from 'vitest';
import { generateContent, emptyReplyMessage } from '../js/llm.js';

const mockPrompts = {
  system: 'You are a Spanish content generator.',
  user: 'Write a short story about a dog.',
};

function mockFetch(status, body) {
  return vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  });
}

describe('generateContent — Claude', () => {
  beforeEach(() => { vi.unstubAllGlobals(); });

  it('calls the Anthropic API endpoint', async () => {
    const fetch = mockFetch(200, {
      content: [{ type: 'text', text: 'Había una vez un perro.' }],
    });
    vi.stubGlobal('fetch', fetch);
    await generateContent(mockPrompts, 'claude', 'sk-ant-key');
    expect(fetch).toHaveBeenCalledOnce();
    expect(fetch.mock.calls[0][0]).toContain('anthropic.com');
  });

  it('sends x-api-key header', async () => {
    const fetch = mockFetch(200, {
      content: [{ type: 'text', text: 'test' }],
    });
    vi.stubGlobal('fetch', fetch);
    await generateContent(mockPrompts, 'claude', 'sk-ant-key');
    const headers = fetch.mock.calls[0][1].headers;
    expect(headers['x-api-key']).toBe('sk-ant-key');
  });

  it('returns the text from the response', async () => {
    vi.stubGlobal('fetch', mockFetch(200, {
      content: [{ type: 'text', text: 'Había una vez un perro.' }],
    }));
    const result = await generateContent(mockPrompts, 'claude', 'sk-ant-key');
    expect(result.text).toBe('Había una vez un perro.');
  });

  it('throws on non-2xx response', async () => {
    vi.stubGlobal('fetch', mockFetch(401, { error: { message: 'Invalid API key' } }));
    await expect(generateContent(mockPrompts, 'claude', 'bad-key')).rejects.toThrow();
  });
});

describe('generateContent — OpenAI', () => {
  beforeEach(() => { vi.unstubAllGlobals(); });

  it('calls the OpenAI API endpoint', async () => {
    const fetch = mockFetch(200, {
      choices: [{ message: { content: 'Un perro y un niño.' } }],
    });
    vi.stubGlobal('fetch', fetch);
    await generateContent(mockPrompts, 'openai', 'sk-openai-key');
    expect(fetch.mock.calls[0][0]).toContain('openai.com');
  });

  it('sends Bearer authorization header', async () => {
    const fetch = mockFetch(200, {
      choices: [{ message: { content: 'test' } }],
    });
    vi.stubGlobal('fetch', fetch);
    await generateContent(mockPrompts, 'openai', 'sk-openai-key');
    const headers = fetch.mock.calls[0][1].headers;
    expect(headers['Authorization']).toBe('Bearer sk-openai-key');
  });

  it('returns the text from the response', async () => {
    vi.stubGlobal('fetch', mockFetch(200, {
      choices: [{ message: { content: 'Un perro y un niño.' } }],
    }));
    const result = await generateContent(mockPrompts, 'openai', 'sk-openai-key');
    expect(result.text).toBe('Un perro y un niño.');
  });

  it('throws on non-2xx response', async () => {
    vi.stubGlobal('fetch', mockFetch(429, { error: { message: 'Rate limit exceeded' } }));
    await expect(generateContent(mockPrompts, 'openai', 'key')).rejects.toThrow();
  });
});

describe('generateContent — Google', () => {
  beforeEach(() => { vi.unstubAllGlobals(); });

  it('calls the Google Gemini API endpoint', async () => {
    const fetch = mockFetch(200, {
      candidates: [{ content: { parts: [{ text: 'El perro corrió.' }] } }],
    });
    vi.stubGlobal('fetch', fetch);
    await generateContent(mockPrompts, 'google', 'google-api-key');
    expect(fetch.mock.calls[0][0]).toMatch(/googleapis\.com|generativelanguage/);
  });

  it('returns the text from the response', async () => {
    vi.stubGlobal('fetch', mockFetch(200, {
      candidates: [{ content: { parts: [{ text: 'El perro corrió.' }] } }],
    }));
    const result = await generateContent(mockPrompts, 'google', 'google-api-key');
    expect(result.text).toBe('El perro corrió.');
  });

  it('throws on non-2xx response', async () => {
    vi.stubGlobal('fetch', mockFetch(403, { error: { message: 'Forbidden' } }));
    await expect(generateContent(mockPrompts, 'google', 'key')).rejects.toThrow();
  });
});

describe('generateContent — provider validation', () => {
  it('throws for unknown provider without calling fetch', async () => {
    await expect(generateContent(mockPrompts, 'mistral', 'key')).rejects.toThrow(/provider/i);
  });
});

describe('generateContent — default models', () => {
  beforeEach(() => { vi.unstubAllGlobals(); });

  it('Claude: sends claude-opus-4-8 when the model is blank', async () => {
    const fetch = mockFetch(200, { content: [{ type: 'text', text: 'test' }] });
    vi.stubGlobal('fetch', fetch);
    await generateContent(mockPrompts, 'claude', 'sk-ant-key', undefined);
    const body = JSON.parse(fetch.mock.calls[0][1].body);
    expect(body.model).toBe('claude-opus-4-8');
  });

  it('OpenAI: sends gpt-6-luna when the model is blank', async () => {
    const fetch = mockFetch(200, { choices: [{ message: { content: 'test' } }] });
    vi.stubGlobal('fetch', fetch);
    await generateContent(mockPrompts, 'openai', 'sk-openai-key', undefined);
    const body = JSON.parse(fetch.mock.calls[0][1].body);
    expect(body.model).toBe('gpt-6-luna');
  });

  it('Google: sends gemini-2.5-flash when the model is blank', async () => {
    const fetch = mockFetch(200, { candidates: [{ content: { parts: [{ text: 'test' }] } }] });
    vi.stubGlobal('fetch', fetch);
    await generateContent(mockPrompts, 'google', 'google-api-key', undefined);
    expect(fetch.mock.calls[0][0]).toContain('/models/gemini-2.5-flash:generateContent');
  });
});

describe('generateContent — temperature passthrough', () => {
  beforeEach(() => { vi.unstubAllGlobals(); });

  it('Claude: includes temperature in the request body when provided', async () => {
    const fetch = mockFetch(200, { content: [{ type: 'text', text: 'test' }] });
    vi.stubGlobal('fetch', fetch);
    await generateContent(mockPrompts, 'claude', 'sk-ant-key', undefined, 0);
    const body = JSON.parse(fetch.mock.calls[0][1].body);
    expect(body.temperature).toBe(0);
  });

  it('Claude: omits temperature from the request body when not provided', async () => {
    const fetch = mockFetch(200, { content: [{ type: 'text', text: 'test' }] });
    vi.stubGlobal('fetch', fetch);
    await generateContent(mockPrompts, 'claude', 'sk-ant-key');
    const body = JSON.parse(fetch.mock.calls[0][1].body);
    expect(body).not.toHaveProperty('temperature');
  });

  it('OpenAI: includes temperature in the request body when provided', async () => {
    const fetch = mockFetch(200, { choices: [{ message: { content: 'test' } }] });
    vi.stubGlobal('fetch', fetch);
    await generateContent(mockPrompts, 'openai', 'sk-openai-key', undefined, 0);
    const body = JSON.parse(fetch.mock.calls[0][1].body);
    expect(body.temperature).toBe(0);
  });

  it('OpenAI: omits temperature from the request body when not provided', async () => {
    const fetch = mockFetch(200, { choices: [{ message: { content: 'test' } }] });
    vi.stubGlobal('fetch', fetch);
    await generateContent(mockPrompts, 'openai', 'sk-openai-key');
    const body = JSON.parse(fetch.mock.calls[0][1].body);
    expect(body).not.toHaveProperty('temperature');
  });

  // Reasoning models such as gpt-6-luna reject any non-default temperature. Each test
  // uses its own model name because the "unsupported" memory is module-level state.
  describe('OpenAI: retry without temperature when the model rejects it', () => {
    const TEMPERATURE_REJECTED = {
      error: {
        message: "Unsupported value: 'temperature' does not support 0 with this model. Only the default (1) value is supported.",
        param: 'temperature',
        code: 'unsupported_value',
      },
    };
    const OK = { choices: [{ message: { content: 'buscar comida → look for food' } }] };

    function sequencedFetch(...responses) {
      const fn = vi.fn();
      for (const [status, body] of responses) {
        fn.mockResolvedValueOnce({ ok: status >= 200 && status < 300, status, json: async () => body });
      }
      return fn;
    }
    const sentBody = (fetch, i) => JSON.parse(fetch.mock.calls[i][1].body);

    it('retries once without temperature and returns the result', async () => {
      const fetch = sequencedFetch([400, TEMPERATURE_REJECTED], [200, OK]);
      vi.stubGlobal('fetch', fetch);
      const result = await generateContent(mockPrompts, 'openai', 'sk', 'reasoning-model-a', 0);
      expect(result.text).toBe('buscar comida → look for food');
      expect(fetch).toHaveBeenCalledTimes(2);
      expect(sentBody(fetch, 0).temperature).toBe(0);
      expect(sentBody(fetch, 1)).not.toHaveProperty('temperature');
    });

    it('skips temperature on later calls to the same model without a failed request', async () => {
      const fetch = sequencedFetch([400, TEMPERATURE_REJECTED], [200, OK], [200, OK]);
      vi.stubGlobal('fetch', fetch);
      await generateContent(mockPrompts, 'openai', 'sk', 'reasoning-model-b', 0);
      await generateContent(mockPrompts, 'openai', 'sk', 'reasoning-model-b', 0);
      expect(fetch).toHaveBeenCalledTimes(3);
      expect(sentBody(fetch, 2)).not.toHaveProperty('temperature');
    });

    it('still sends temperature to a different model', async () => {
      const fetch = sequencedFetch([400, TEMPERATURE_REJECTED], [200, OK], [200, OK]);
      vi.stubGlobal('fetch', fetch);
      await generateContent(mockPrompts, 'openai', 'sk', 'reasoning-model-c', 0);
      await generateContent(mockPrompts, 'openai', 'sk', 'non-reasoning-model-c', 0);
      expect(sentBody(fetch, 2).temperature).toBe(0);
    });

    it('detects the rejection from the message when param is absent', async () => {
      const fetch = sequencedFetch(
        [400, { error: { message: TEMPERATURE_REJECTED.error.message } }],
        [200, OK],
      );
      vi.stubGlobal('fetch', fetch);
      await generateContent(mockPrompts, 'openai', 'sk', 'reasoning-model-d', 0);
      expect(fetch).toHaveBeenCalledTimes(2);
    });

    it('does not retry on unrelated errors', async () => {
      const fetch = sequencedFetch([401, { error: { message: 'Incorrect API key provided' } }]);
      vi.stubGlobal('fetch', fetch);
      await expect(generateContent(mockPrompts, 'openai', 'sk', 'reasoning-model-e', 0))
        .rejects.toThrow('Incorrect API key provided');
      expect(fetch).toHaveBeenCalledOnce();
    });

    it('surfaces the error if the retry also fails', async () => {
      const fetch = sequencedFetch(
        [400, TEMPERATURE_REJECTED],
        [500, { error: { message: 'The server had an error' } }],
      );
      vi.stubGlobal('fetch', fetch);
      await expect(generateContent(mockPrompts, 'openai', 'sk', 'reasoning-model-f', 0))
        .rejects.toThrow('The server had an error');
      expect(fetch).toHaveBeenCalledTimes(2);
    });
  });

  it('Google: includes temperature in generationConfig when provided', async () => {
    const fetch = mockFetch(200, { candidates: [{ content: { parts: [{ text: 'test' }] } }] });
    vi.stubGlobal('fetch', fetch);
    await generateContent(mockPrompts, 'google', 'google-api-key', undefined, 0);
    const body = JSON.parse(fetch.mock.calls[0][1].body);
    expect(body.generationConfig.temperature).toBe(0);
  });

  it('Google: omits temperature from generationConfig when not provided', async () => {
    const fetch = mockFetch(200, { candidates: [{ content: { parts: [{ text: 'test' }] } }] });
    vi.stubGlobal('fetch', fetch);
    await generateContent(mockPrompts, 'google', 'google-api-key');
    const body = JSON.parse(fetch.mock.calls[0][1].body);
    expect(body.generationConfig).not.toHaveProperty('temperature');
  });
});

describe('generateContent — max output tokens scale with requested length', () => {
  beforeEach(() => { vi.unstubAllGlobals(); });

  // Regression guard: max_tokens was previously hardcoded to 2048 on the Claude
  // path, which silently truncated any request for content longer than ~1400-1600
  // words (e.g. a 2500-word Article) regardless of what the user asked for.

  it('Claude: default max_tokens (no target word count given) stays at 2048', async () => {
    const fetch = mockFetch(200, { content: [{ type: 'text', text: 'test' }] });
    vi.stubGlobal('fetch', fetch);
    await generateContent(mockPrompts, 'claude', 'sk-ant-key');
    const body = JSON.parse(fetch.mock.calls[0][1].body);
    expect(body.max_tokens).toBe(2048);
  });

  it('Claude: max_tokens scales up for a large requested word count', async () => {
    const fetch = mockFetch(200, { content: [{ type: 'text', text: 'test' }] });
    vi.stubGlobal('fetch', fetch);
    await generateContent(mockPrompts, 'claude', 'sk-ant-key', undefined, undefined, 2500);
    const body = JSON.parse(fetch.mock.calls[0][1].body);
    expect(body.max_tokens).toBeGreaterThan(2048);
  });

  it('Claude: max_tokens for a small requested word count never drops below the 2048 floor', async () => {
    const fetch = mockFetch(200, { content: [{ type: 'text', text: 'test' }] });
    vi.stubGlobal('fetch', fetch);
    await generateContent(mockPrompts, 'claude', 'sk-ant-key', undefined, undefined, 100);
    const body = JSON.parse(fetch.mock.calls[0][1].body);
    expect(body.max_tokens).toBe(2048);
  });

  // Reasoning models such as gpt-6-luna reject max_tokens outright ("Use
  // 'max_completion_tokens' instead"); older OpenAI models accept either.
  it('OpenAI: sends a max_completion_tokens field that scales with the requested word count', async () => {
    const fetch = mockFetch(200, { choices: [{ message: { content: 'test' } }] });
    vi.stubGlobal('fetch', fetch);
    await generateContent(mockPrompts, 'openai', 'sk-openai-key', undefined, undefined, 2500);
    const body = JSON.parse(fetch.mock.calls[0][1].body);
    expect(body.max_completion_tokens).toBeGreaterThan(2048);
    expect(body).not.toHaveProperty('max_tokens');
  });

  it('Google: sends a maxOutputTokens field that scales with the requested word count', async () => {
    const fetch = mockFetch(200, { candidates: [{ content: { parts: [{ text: 'test' }] } }] });
    vi.stubGlobal('fetch', fetch);
    await generateContent(mockPrompts, 'google', 'google-api-key', undefined, undefined, 2500);
    const body = JSON.parse(fetch.mock.calls[0][1].body);
    expect(body.generationConfig.maxOutputTokens).toBeGreaterThan(2048);
  });

  it('does not let the computed token budget run away for extreme word counts', async () => {
    const fetch = mockFetch(200, { content: [{ type: 'text', text: 'test' }] });
    vi.stubGlobal('fetch', fetch);
    await generateContent(mockPrompts, 'claude', 'sk-ant-key', undefined, undefined, 1_000_000);
    const body = JSON.parse(fetch.mock.calls[0][1].body);
    expect(body.max_tokens).toBeLessThanOrEqual(8192);
  });
});

describe('generateContent — finish status', () => {
  beforeEach(() => { vi.unstubAllGlobals(); });

  // One builder per provider, so every case below runs against all three shapes.
  const PROVIDERS = {
    openai: {
      done: 'stop', limit: 'length', blocked: 'content_filter',
      reply: (text, reason) => ({ choices: [{ message: { content: text }, finish_reason: reason }] }),
    },
    claude: {
      done: 'end_turn', limit: 'max_tokens', blocked: 'refusal',
      reply: (text, reason) => ({ content: text ? [{ type: 'text', text }] : [], stop_reason: reason }),
    },
    google: {
      done: 'STOP', limit: 'MAX_TOKENS', blocked: 'SAFETY',
      reply: (text, reason) => ({
        candidates: [{ content: text ? { parts: [{ text }] } : { role: 'model' }, finishReason: reason }],
      }),
    },
  };

  async function generate(provider, body) {
    vi.stubGlobal('fetch', mockFetch(200, body));
    return generateContent(mockPrompts, provider, 'key');
  }

  describe.each(Object.entries(PROVIDERS))('%s', (provider, { done, limit, blocked, reply }) => {
    it('normal stop with text is complete', async () => {
      const result = await generate(provider, reply('Fin.', done));
      expect(result).toMatchObject({ text: 'Fin.', status: 'complete', hitTokenLimit: false });
    });

    it('token limit with text is truncated, and the partial text is kept', async () => {
      const result = await generate(provider, reply('El perro corrió y', limit));
      expect(result).toMatchObject({ text: 'El perro corrió y', status: 'truncated', hitTokenLimit: true });
    });

    it('token limit with no text is empty', async () => {
      const result = await generate(provider, reply('', limit));
      expect(result).toMatchObject({ text: '', status: 'empty', hitTokenLimit: true });
    });

    it('normal stop with only whitespace is empty', async () => {
      const result = await generate(provider, reply(' \n ', done));
      expect(result.status).toBe('empty');
    });

    it('any other abnormal stop with text is truncated, but not by the token limit', async () => {
      const result = await generate(provider, reply('El perro', blocked));
      expect(result).toMatchObject({ status: 'truncated', hitTokenLimit: false });
    });

    it('a response with no reply in it is empty, not a raw TypeError', async () => {
      const result = await generate(provider, {});
      expect(result).toMatchObject({ text: '', status: 'empty', hitTokenLimit: false });
    });
  });

  it('OpenAI: null content (a refusal) is empty', async () => {
    const result = await generate('openai', {
      choices: [{ message: { content: null, refusal: 'No.' }, finish_reason: 'stop' }],
    });
    expect(result.status).toBe('empty');
  });

  it('OpenAI: reports truncation on the retry without temperature too', async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce({ ok: false, status: 400, json: async () => ({ error: { param: 'temperature' } }) })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => PROVIDERS.openai.reply('La', 'length') });
    vi.stubGlobal('fetch', fetch);
    const result = await generateContent(mockPrompts, 'openai', 'sk', 'reasoning-model-status', 0);
    expect(result.status).toBe('truncated');
  });

  it('Claude: skips a thinking block before the text', async () => {
    const result = await generate('claude', {
      content: [{ type: 'thinking', thinking: 'Hmm' }, { type: 'text', text: 'Hola.' }],
      stop_reason: 'end_turn',
    });
    expect(result.text).toBe('Hola.');
  });

  it('Google: joins text parts and skips thought parts', async () => {
    const result = await generate('google', {
      candidates: [{
        content: { parts: [{ text: 'Hmm', thought: true }, { text: 'Hola, ' }, { text: 'Ana.' }] },
        finishReason: 'STOP',
      }],
    });
    expect(result.text).toBe('Hola, Ana.');
  });
});

describe('a reply lost to the reasoning phase', () => {
  beforeEach(() => { vi.unstubAllGlobals(); });

  async function generate(provider, body) {
    vi.stubGlobal('fetch', mockFetch(200, body));
    return generateContent(mockPrompts, provider, 'key');
  }

  // The shape of a captured gpt-6-luna Crosstalk response (2026-12-14: 1240
  // completion tokens, 1023 of them reasoning), altered so reasoning used all 2048.
  const openAI = (reasoning, reason) => ({
    choices: [{ message: { role: 'assistant', content: '' }, finish_reason: reason }],
    usage: { completion_tokens: 2048, completion_tokens_details: { reasoning_tokens: reasoning } },
  });

  it('OpenAI: reports the reasoning tokens, and the message blames the reasoning', async () => {
    const result = await generate('openai', openAI(2048, 'length'));
    expect(result).toMatchObject({ status: 'empty', hitTokenLimit: true, reasoningTokens: 2048 });
    expect(emptyReplyMessage(result)).toMatch(/reasoning/);
  });

  it('Google: reports thoughtsTokenCount as reasoning tokens', async () => {
    const result = await generate('google', {
      candidates: [{ content: { role: 'model' }, finishReason: 'MAX_TOKENS' }],
      usageMetadata: { thoughtsTokenCount: 2040 },
    });
    expect(result.reasoningTokens).toBe(2040);
    expect(emptyReplyMessage(result)).toMatch(/reasoning/);
  });

  it('does not blame reasoning when the model stopped normally', async () => {
    const result = await generate('openai', openAI(300, 'stop'));
    expect(emptyReplyMessage(result)).not.toMatch(/reasoning/);
  });

  it('does not blame reasoning when none was reported', async () => {
    const result = await generate('claude', { content: [], stop_reason: 'max_tokens' });
    expect(result.reasoningTokens).toBe(0);
    expect(emptyReplyMessage(result)).not.toMatch(/reasoning/);
  });
});
