import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CASES, buildCaseConfig } from '../evals/cases.js';
import { generateCase, renderStory } from '../evals/generate.js';
import { validateConfig } from '../js/config.js';
import { buildSystemPrompt, buildUserPrompt } from '../js/prompt.js';

const openAIReply = (content, finishReason = 'stop') => ({
  model: 'gpt-6-luna-2026-10-01',
  choices: [{ message: { content }, finish_reason: finishReason }],
  usage: { completion_tokens: 900, completion_tokens_details: { reasoning_tokens: 600 } },
});

function stubFetch(body) {
  const fetch = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => body });
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

describe('eval cases', () => {
  it('cover a story and an article at each of A1, A2 and B1', () => {
    const pairs = CASES.map(c => `${c.cefrLevel} ${c.outputFormat}`).sort();
    expect(pairs).toEqual([
      'A1 Article', 'A1 Single story', 'A2 Article', 'A2 Single story', 'B1 Article', 'B1 Single story',
    ]);
  });

  it.each(CASES.map(c => [c.id, c]))('%s is a config the app would accept', (_, testCase) => {
    expect(validateConfig(buildCaseConfig(testCase)).errors).toEqual([]);
  });

  it('have unique ids, since ids become file names', () => {
    expect(new Set(CASES.map(c => c.id)).size).toBe(CASES.length);
  });
});

describe('generateCase', () => {
  const API_KEY = 'sk-test-not-a-real-key';
  beforeEach(() => { vi.unstubAllGlobals(); });

  it('sends exactly the prompts the app would send, and records them', async () => {
    const fetch = stubFetch(openAIReply('## Título\n\nHola.'));
    const record = await generateCase(CASES[0], API_KEY);
    const config = buildCaseConfig(CASES[0]);
    const sent   = JSON.parse(fetch.mock.calls[0][1].body);
    expect(sent.messages.map(m => m.content)).toEqual([buildSystemPrompt(config), buildUserPrompt(config)]);
    expect(record.request).toEqual(sent);
    expect(record.config).toEqual(config);
  });

  it('records the reply, its status and the raw response with token usage', async () => {
    stubFetch(openAIReply('## Título\n\nHola', 'length'));
    const record = await generateCase(CASES[0], API_KEY);
    expect(record.reply).toMatchObject({ text: '## Título\n\nHola', status: 'truncated' });
    expect(record.response.usage.completion_tokens).toBe(900);
    expect(record.response.model).toBe('gpt-6-luna-2026-10-01');
  });

  it('never records the API key', async () => {
    stubFetch(openAIReply('Hola.'));
    const record = await generateCase(CASES[0], API_KEY);
    expect(JSON.stringify(record)).not.toContain(API_KEY);
  });

  it('restores the real fetch, even when the request fails', async () => {
    const fetch = vi.fn().mockRejectedValue(new TypeError('network down'));
    vi.stubGlobal('fetch', fetch);
    await expect(generateCase(CASES[0], API_KEY)).rejects.toThrow('network down');
    expect(globalThis.fetch).toBe(fetch);
  });
});

describe('renderStory', () => {
  it('contains only the piece, so it can be read blind', () => {
    const record = { reply: { text: '## Título\n\nHola.', status: 'complete' } };
    expect(renderStory(record)).toBe('## Título\n\nHola.\n');
  });

  it('marks an incomplete piece', () => {
    const record = { reply: { text: 'Hola', status: 'truncated' } };
    expect(renderStory(record)).toBe('Hola\n\n[truncated]\n');
  });
});
