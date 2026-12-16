// Generates every case in cases.js with the app's own prompt and API code, and saves
// each piece with the exact request and response. Makes real, billed API calls, so it
// is run by hand and never in CI.
//
//   node evals/generate.js before             one sample of each case
//   node evals/generate.js before --runs 3    three samples of each
//   node evals/generate.js before --dry-run   print the prompts; no API calls
//
// Reads the key from OPENAI_API_KEY. The key is never printed or saved.

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CASES, buildCaseConfig } from './cases.js';
import { DEFAULT_MODELS } from '../js/config.js';
import { buildSystemPrompt, buildUserPrompt } from '../js/prompt.js';
import { generateContent } from '../js/llm.js';

const EVALS_DIR = dirname(fileURLToPath(import.meta.url));
const REPO_DIR  = dirname(EVALS_DIR);

function buildPrompts(config) {
  return { system: buildSystemPrompt(config), user: buildUserPrompt(config) };
}

// Wraps fetch for one call to capture what generateContent() really sent and received.
// Only the bodies are kept: the API key travels in the headers.
export async function generateCase(testCase, apiKey) {
  const config    = buildCaseConfig(testCase);
  const realFetch = globalThis.fetch;
  let request, response;

  globalThis.fetch = async (url, options) => {
    request = JSON.parse(options.body);
    const result = await realFetch(url, options);
    const body   = await result.json();
    response = body;
    return { ok: result.ok, status: result.status, json: async () => body };
  };

  try {
    const reply = await generateContent(
      buildPrompts(config), config.provider, apiKey, DEFAULT_MODELS[config.provider],
      undefined, config.outputLength
    );
    return { caseId: testCase.id, generatedAt: new Date().toISOString(), config, request, reply, response };
  } finally {
    globalThis.fetch = realFetch;
  }
}

// Only the piece, with nothing that gives away which prompt version wrote it.
export function renderStory({ reply }) {
  const marker = reply.status === 'complete' ? '' : `\n\n[${reply.status}]`;
  return `${reply.text.trim()}${marker}\n`;
}

function git(...args) {
  return execFileSync('git', args, { cwd: REPO_DIR, encoding: 'utf8' }).trim();
}

function describeCode() {
  return {
    appVersion: JSON.parse(readFileSync(join(REPO_DIR, 'package.json'), 'utf8')).version,
    commit: git('rev-parse', 'HEAD'),
    uncommittedChanges: git('status', '--porcelain', '--', 'js', 'evals') !== '',
  };
}

function parseArgs(args) {
  const runsAt = args.indexOf('--runs');
  const runs   = runsAt === -1 ? 1 : Number(args[runsAt + 1]);
  const label  = args[0];
  if (!label || !/^[\w-]+$/.test(label) || label.startsWith('--') || !Number.isInteger(runs) || runs < 1) {
    throw new Error('Usage: node evals/generate.js <label> [--runs N] [--dry-run]');
  }
  return { label, runs, dryRun: args.includes('--dry-run') };
}

async function main() {
  const { label, runs, dryRun } = parseArgs(process.argv.slice(2));

  if (dryRun) {
    for (const testCase of CASES) {
      const { system, user } = buildPrompts(buildCaseConfig(testCase));
      console.log(`===== ${testCase.id} =====\n${system}\n\n----- user -----\n${user}\n`);
    }
    return;
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error('OPENAI_API_KEY is not set.');

  const outDir = join(EVALS_DIR, 'runs', label);
  if (existsSync(outDir)) throw new Error(`${outDir} already exists. Use another label; runs are never overwritten.`);
  mkdirSync(outDir, { recursive: true });

  const code = describeCode();
  let failures = 0;
  for (const testCase of CASES) {
    for (let run = 1; run <= runs; run++) {
      const name = `${testCase.id}-${run}`;
      try {
        const record = await generateCase(testCase, apiKey);
        writeFileSync(join(outDir, `${name}.json`), JSON.stringify({ label, code, ...record }, null, 2) + '\n');
        writeFileSync(join(outDir, `${name}.md`), renderStory(record));
        console.log(`${name}: ${record.reply.status}, ${record.response.usage?.completion_tokens ?? '?'} tokens`);
      } catch (err) {
        failures++;
        console.error(`${name}: FAILED: ${err.message}`);
      }
    }
  }
  console.log(`Saved to ${outDir}`);
  if (failures) process.exitCode = 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch(err => { console.error(err.message); process.exitCode = 1; });
}
