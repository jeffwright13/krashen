# Krashen vs Simply Fluent: what to change and what to protect

**Repository:** `krashen` @ `7dec4db` (v5.7.1), working tree clean apart from untracked docs and the brief · **Date:** 2026-12-14 · **Evidence record:** [COMPARISON.md](COMPARISON.md). IDs such as D-006 or S-13 link to full entries there.

Nothing in the application was changed. Checks were offline only: the existing test suites, plus prompt capture through the app's own builders against a stubbed `fetch`. No model was called.

---

## Short answer: what to change first, and what to leave alone

**Change first:** five items, all small, none adding a model call.

1. **Stop letting the level choose the subject, and say the reader is an adult.** Krashen's A0–A2 descriptions carry "Topics: self, family, immediate surroundings" and "Topics: daily routines, shopping…". The prompt also never says the reader is an adult, and the UI's only example topic is "a dog and a boy explore a forest". SF's central idea, two independent dials, is right for Jeff's use. This is the highest-value prompt change. Pair it with three lines of fiction craft, one premise-fidelity sentence, and an anti-padding clause on the length line. ([D-006](COMPARISON.md#d-006), [S-01](COMPARISON.md#s-01), [D-007](COMPARISON.md#d-007), [D-009](COMPARISON.md#d-009), [D-039](COMPARISON.md#d-039))
2. **Give articles a factual-integrity and specificity standard.** Today the whole article instruction is "Expository… No narrative characters or story arc. Educational register." Nothing forbids invented numbers, dates or quotes, and "No narrative characters" forbids the human examples that make articles readable. ([D-008](COMPARISON.md#d-008), [S-13](COMPARISON.md#s-13), [S-16](COMPARISON.md#s-16), [S-18](COMPARISON.md#s-18), [G-02](COMPARISON.md#g-02))
3. **Make incomplete output visible.** Krashen never reads the provider's stop or finish reason. It never compares the delivered length with the request, and its word count includes the title. A cut-off, empty or half-length piece is saved and shown as if complete. SF only asks the assistant to self-report. Krashen controls its own host and can check this deterministically. ([D-051](COMPARISON.md#d-051), [D-059](COMPARISON.md#d-059), [D-049](COMPARISON.md#d-049), [G-08](COMPARISON.md#g-08))
4. **Make the dialect blocks level- and format-aware, and specify Spanish dialogue punctuation.** The Mexican block commands slang "throughout", *¡no manches!* and *güey* included, at A1 under a 550-word cap and inside expository articles. ([D-035](COMPARISON.md#d-035), [D-036](COMPARISON.md#d-036), [D-028](COMPARISON.md#d-028))
5. **Fix two renderer defects that surface in the reading.** Hyphen-led dialogue renders as a bulleted list, and `# ` lines appear as literal hashes. Merge the duplicated renderer so the fix lands once. ([D-029](COMPARISON.md#d-029), [D-027](COMPARISON.md#d-027), [D-058](COMPARISON.md#d-058))

**Leave alone:** the form-instead-of-interview setup, the single-piece 50–3000-word model, Define with lemma and vocab tracking, the frequency cap, A0, the formats beyond story and article, Krashen's preterite-plus-imperfect A2 policy (better for Spanish than SF's "simple past"), emphasis rendering, and the debug panel. Do **not** import SF's chat workflow, chapters-for-parity, covers, its no-bold/italic rule, or its "tell me doubts in the chat" channel. Krashen has no chat, and the right adaptation is to tell the model to *omit or write around* what it is unsure of ([§4](#4-protection-list)).

---

## Answers to the three questions

**1. What useful things does SF ask for that Krashen omits or handles less well?** The substantive gaps are content standards, not workflow. They are: an adult audience and subject complexity independent of level ([S-01](COMPARISON.md#s-01), [D-006](COMPARISON.md#d-006)); fiction craft, meaning stakes, dramatized feeling, subtext and an earned ending with no moral ([S-08–S-12](COMPARISON.md#s-08)); non-fiction integrity and structure, meaning no invented specifics, a concrete opening, building points, people kept in and no padding ([S-13–S-18](COMPARISON.md#s-13), [D-039](COMPARISON.md#d-039)); scaffolding rather than banning a necessary above-level word ([D-047](COMPARISON.md#d-047)); dialogue punctuation ([D-036](COMPARISON.md#d-036)); and disclosure of shortfall and incompleteness ([D-059](COMPARISON.md#d-059), [D-051](COMPARISON.md#d-051)). Most of SF's length is chat-host protocol (interview, file handoff, "Type continue.", covers, split pastes) that Krashen does not need ([OUT list](COMPARISON.md#10-out-exemption-list)).

**2. Where both address the same need, how do they differ?** There are **59 overlaps handled differently** ([register](COMPARISON.md#5-difference-register)). The ones a reader would notice:

| Topic | What changes | What the reader would notice | Keep |
|---|---|---|---|
| Subject vs level | Krashen ties low-level topics to self, family and routine | Simpler subjects, not only simpler language | SF approach ([D-006](COMPARISON.md#d-006)) |
| Regional variety | Krashen is far more specific, but its slang is mandatory everywhere | Slang in A1 narration and in articles | Krashen's specificity, made level-aware ([D-035](COMPARISON.md#d-035)) |
| Length | One free number with "firm target", versus chapter ranges and "do not pad" | Possible recap endings; shortfalls never reported | Krashen's number plus SF's anti-padding plus a check ([D-039](COMPARISON.md#d-039), [D-059](COMPARISON.md#d-059)) |
| Above-level words | Banned by cap versus used once with context | Unglossed hard words, more Define lookups | Experiment ([D-047](COMPARISON.md#d-047)) |
| A2 past tense | Preterite + imperfect versus "simple past" | More natural Spanish narration | Krashen ([D-041](COMPARISON.md#d-041)) |
| Truncation | Undetected versus assistant asked to continue | A piece that stops mid-sentence with no notice | Krashen, with deterministic detection ([D-051](COMPARISON.md#d-051)) |
| Lookup | Define (lemma, context, cache, vocab) versus SF tap-translate | A richer lookup | Krashen ([D-037](COMPARISON.md#d-037)) |

**3. What does Krashen already do better, and how should it be protected?** Its strengths are structural no-spoiler delivery, zero-question setup with remembered defaults, deterministic config validation, the frequency cap and A0, the extra formats, narrative person, Define with lemma and vocab, multi-format export, session recovery, the visible prompt debug panel, and 365 passing unit tests ([L-01–L-17](COMPARISON.md#7-local-only-list)). Each has a regression guard in [§4](#4-protection-list).

---

## 1. Coverage summary

| Measure | Value |
|---|---|
| Atomic comparison rows | **134**: MATCH 2 · DIFF **59** · SF-ONLY 31 · LOCAL-ONLY 17 · SHARED-GAP 10 · UNKNOWN 4 · OUT 11 ([reconciliation](COMPARISON.md#12-reconciliation)) |
| Different approaches to a shared need | **59**, each with its own entry D-001 to D-059 ([difference register](COMPARISON.md#5-difference-register)) |
| Formats traced | Single story, Article, Dialogue only, Q&A, Crosstalk script. All share one path; only Article and narrative person branch ([§2.2](COMPARISON.md#22-trace-new-story-vs-new-article)) |
| Levels | A0, A1, A2, B1, B2, C1, C2 (A0 is a local extension); T05 sweep of A1–B2 observed |
| Dialects | Mexican (probes), Rioplatense, Castilian, Central American, Neutral |
| Active generation paths | One model call for generation (C1). Define (C2) and key test (C3) are separate. No continuation, regeneration, outline, title, QA or fallback calls exist. |
| Tests run | `vitest run`: 333 passed / 0 failed. `node tests/run.js`: 32 passed / 0 failed. Both Observed. |
| Captured requests | T01, T03, T04, T05, T06, T10 built with the app's builders. T01/T03 dispatched through `generateContent` to a stubbed `fetch` for all three providers. |
| Executed probes | T08 export, import and render round trip; SF-format import; non-Spanish prompt; empty-output word count |
| Inaccessible boundaries | Provider-side request handling and reasoning-token accounting ([U-01](COMPARISON.md#u-01)); actual prose ([U-02](COMPARISON.md#u-02)); SF's internals and importer ([U-03](COMPARISON.md#u-03)) |
| Blind spots | `js/app.js` orchestration was reconstructed from source, not executed: it needs the DOM, and no test imports it. Reader display was observed through the export renderer, which `diff` confirms is identical. |
| Mechanical reconciliation | Script check: 59 DIFF rows ↔ 59 unique register entries; 132 anchors, zero dangling links; 152 `path:line` citations all in range |

---

## 2. Ranked recommendations

Ranking weighs reader impact × scope ÷ (effort × regression risk), adjusted for evidence strength. Prompt items rest on Observed requests with Inferred effects. Each is therefore paired with a check (§5) and, where it affects prose, a paired evaluation (§6).

### First batch

| # | Change | IDs | Components | Effort | Cost direction | Regression risk | Confidence |
|---|---|---|---|---|---|---|---|
| 1 | **Implemented 2026-12-15 (`feature/prompt-quality`), first wording lost a blind comparison, revised:** Two-dial audience, fiction note, premise fidelity, concreteness, anti-padding, output-only | D-006, S-01, D-007, S-07–S-10, S-12, D-009, D-040, D-039, D-002 (prompt half), S-29 | `js/prompt.js` (`CEFR_DESCRIPTIONS`, `buildSystemPrompt` output requirements, `buildUserPrompt`); `index.html:110` placeholder; `tests/prompt.test.js` | S | +~120 input tokens per call (≈ +25% of a ~480-token prompt; output dominates cost) | Medium: subject complexity at A0/A1 could raise lookups | Medium (mechanism high, reader effect unmeasured) |
| 2 | **Implemented 2026-12-15, first wording lost a blind comparison, revised:** Article integrity and structure note | D-008, S-13–S-19, G-02, D-039 | `js/prompt.js` `FORMAT_NOTES.Article`; tests | S | +~150 input tokens on Articles | Low–medium: articles may hedge or shorten | Medium |
| 3 | **Truncation and empty replies done 2026-12-15; shortfall and word count open:** Visible truncation, empty-response and shortfall notices; honest word count | D-051, G-08, D-059, D-049, D-050 | `js/llm.js` (return shape, reason flags), `js/app.js` `handleGenerate`, `js/display.js` metadata, new pure module (e.g. `js/length.js`); tests | M | None (no calls added) | Low: notices only, no auto-retry | High |
| 4 | **Dialogue done 2026-12-14; dialect wording implemented 2026-12-15, first wording lost a blind comparison, revised:** Level- and format-aware dialect wording; raya dialogue; blank line per turn | D-035, D-034, D-036, D-028, D-041 (idiom half) | `js/prompt.js` `DIALECT_DESCRIPTIONS`, `buildSystemPrompt`; tests | S | Slight decrease (Mexican block shrinks from 677 chars) | Medium: pieces could feel less regional | Medium |
| 5 | **Done 2026-12-14:** Renderer: `# ` → `<h2>`; hyphen dialogue not a list; one shared renderer | D-027, D-029, D-058, L-15 | `js/display.js`, `js/export.js` → new shared module; `js/apgWebExport.js` check; display/export tests | S–M | None | Low–medium: a Q&A list of `- ¿…?` questions would become paragraphs (guard test) | High |

Item 3 touches four or more files. Under the repository's CLAUDE.md that needs a short plan and approval before implementation, so treat this report as the proposal, not the plan.

### Backlog (all other actionable IDs)

| Rank | Change | IDs | Components | Effort | Why / risk | Confidence |
|---|---|---|---|---|---|---|
| B1 | Escape and flatten front-matter values (multi-line topic breaks `.md` re-import, Observed) | D-025 | `js/export.js:46–64`, `js/import.js:37–39` | S | Real data-loss bug; trivial fix | High |
| B2 | Validate length 50–3000 in `validateConfig` | D-014 | `js/config.js` | S | Prevents negative or unreachable requests | High |
| B3 | Title instruction names the target language; tolerate `# `/preamble on line 1. First switch `js/app.js:90–91` and `js/apgWebExport.js:79` to `splitTitleBody` (`js/markdown.js`, PR #6 review), so the looser rule applies everywhere | D-021, D-002, S-27 | `js/prompt.js:125`, `js/app.js:90–91`, `js/display.js:114–121` | S | English or lost titles | Medium |
| B4 | Delimit topic material; "entire piece including title in {targetLanguage}"; label learner notes | G-09 | `js/prompt.js:78–80, 104, 125` | S | T10-type injection; low risk for a single user | Medium |
| B5 | **Implemented 2026-12-15, not yet compared for these formats:** Send SPEC's format descriptions for Dialogue, Q&A and Crosstalk | L-04, D-013 | `js/prompt.js:92–94`; fix `docs/SPEC.md:36–37` drift | S | The model currently gets only the label | Medium |
| B6 | Above-level word allowance plus optional natural recycling: experiment | D-047, S-19, G-04 | `js/prompt.js:42–44` | S | Could erode the cap; evaluate per §6 | Low |
| B7 | Investigate reasoning-token budget on default models | U-01 | `js/llm.js:12–23` | S | If confirmed, raise the floor or set reasoning effort | Low until data |
| B8 | Spanish-only gating or language-keyed level text | D-011, D-046 | `js/prompt.js:3–24, 40–53` | S–M | Needs product decision (Q2) | High (defect), decision open |
| B9 | HTML `lang` from config; `language:` in `.md` | D-022 | `js/export.js:52–60, 109` | S | Wrong `lang` for non-Spanish | High |
| B10 | Language-leakage warning (English stopword ratio) | G-07, S-28 | new pure check + display notice | S | Warning only | Medium |
| B11 | C1/C2 wording experiment ("native adult prose" vs "density at every turn") | D-044, D-045 | `js/prompt.js:9–10` | S | Unknown which reads better | Low |
| B12 | Sentence-rhythm line per level | D-038 | `js/prompt.js` | S | Mild | Low |
| B13 | **Done 2026-12-14:** Move orphan sentence-ceiling bullet under a heading | L-07 | `js/prompt.js` | XS | Cosmetic prompt hygiene | High |
| B14 | **Done 2026-12-14:** One source of truth for default models (`claude-opus-4-5` vs `claude-opus-4-8`) | L-14 | `js/config.js`, `js/llm.js`, `js/storage.js`, `js/app.js` | XS | Maintenance | High |
| B15 | Validate `cefr` on import; export `format:` | D-023, D-024 | `js/import.js`, `js/export.js` | XS | Minor | High |
| B16 | "Suggest topics" action for a blank topic | D-017, S-05 | new prompt builder + UI | M | One extra call when used | Low |
| B17 | Hidden-plan sentence for long requests | S-20 | `js/prompt.js` | XS | May leak the plan (B3 catches it) | Low |
| B18 | Short-article subheading rule | G-03 | `js/prompt.js` | XS | Minor | Low |
| B19 | "No tables, code, HTML"; "never abbreviate" | D-030, S-24 | `js/prompt.js` | XS | Cheap hygiene | Medium |
| B20 | Per-option level tooltips; per-level default length hint | D-012, S-04 | `index.html` | XS | Matters for a public release | Medium |
| B21 | Free-text "Misc instructions" with stated precedence | D-005 | per `docs/PLAN.md:889` | M | Existing backlog item; state precedence (G-09) | Medium |
| B22 | Sectioned generation for long requests | D-048, S-21 | `js/app.js`, `js/prompt.js` | L | Only if D-059 data show frequent shortfall above 1500 words | Low |
| B23 | Opt-in "Continue" after truncation | D-055 | `js/prompt.js`, `js/app.js` | M | Doubles input tokens; only after D-051 data | Low |
| B24 | Accept SF-format `story.md` on import | D-032 | `js/import.js` | S | Only if wanted (Q4) | High (mechanics) |
| B25 | Series and continuity state | G-06, S-03, S-06, S-22 | design pass per `docs/PLAN.md:749` | L | Product decision | — |
| B26 | Deterministic level and vocabulary diagnostics | G-05, G-10 | `evals/` (outside CI) | L | Needs a frequency list with stated provenance | Low |
| B27 | Optional `_x_` emphasis | D-031 | renderer | XS | Underscores in names | Low |

**Low-value or rejected, kept visible:**

| Item | Reason |
|---|---|
| SF interview and one follow-up question ([D-003](COMPARISON.md#d-003), [S-02](COMPARISON.md#s-02)) | Adds round trips; the form already captures the answers |
| Self-checks for completeness, level, translations and facts ([S-25](COMPARISON.md#s-25), [S-26](COMPARISON.md#s-26), [S-28](COMPARISON.md#s-28), [S-30](COMPARISON.md#s-30)) | Unverifiable; replaced by deterministic checks or prompt rules |
| Under-length correction mid-draft ([S-23](COMPARISON.md#s-23)) | Replaced by the post-hoc D-059 |
| "End scenes early" ([S-11](COMPARISON.md#s-11)) | Chapter-scale advice |
| Sources and citations ([G-01](COMPARISON.md#g-01)) | No retrieval in a browser-only app; clutter |
| Chat-language, cover, author and fallback-paste protocol ([O-01–O-11](COMPARISON.md#10-out-exemption-list)) | Outside product goals |
| Silent automatic retries ([D-055](COMPARISON.md#d-055)) | Spends the user's key without consent |

---

## 3. Concrete proposed changes (first batch)

Wording follows the existing template style in `js/prompt.js`: string concatenation with `${config.*}` variables preserved. These are proposals only; nothing has been patched.

### Item 1: two dials, adult reader, fiction note, premise fidelity, anti-padding

**Current behaviour** (`js/prompt.js:5–6, 84`, Observed in the T01 capture):
> A1: "…Very short simple sentences. **Topics: self, family, immediate surroundings.**"
> A2: "…Short clear sentences with basic connectors (y, pero, porque, cuando). **Topics: daily routines, shopping, local environment.**"
> "- Produce natural, engaging content calibrated to the level above."

**Desired behaviour:** the level limits language only. The model knows the reader is an adult and keeps the premise. Fiction gets minimal craft cues. Length is reached with substance.

**Smallest intervention:**

```js
// CEFR_DESCRIPTIONS: drop subject clauses; add one-idea rule at A1
A1: 'Beginner. Basic high-frequency vocabulary only. Present tense; ir a + infinitive for near future. Very short simple sentences, one idea per sentence.',
A2: 'Elementary. Common everyday vocabulary. Pretérito indefinido and imperfecto for past events. Short clear sentences with basic connectors (y, pero, porque, cuando). No idioms outside dialogue.',
B1: '…Varied subordination with standard discourse connectors. Abstract ideas introduced simply and directly.',   // "topics" → "ideas"
// C1/C2 left for the B11 experiment

// buildSystemPrompt, Output Requirements
`## Output Requirements\n` +
`- The reader is an adult. The CEFR level limits the language, never the subject: keep the topic as serious, specific and interesting as it deserves, unless the topic itself asks for something simpler (e.g. a children's fable).\n` +
`- Treat the topic as the brief: keep everything it specifies and invent only what it leaves open.\n` +
`- Prefer concrete details (named objects, times, places) to general statements.\n` +
`- Produce natural, engaging content calibrated to the level above.\n` +
`- Do not include translations, glosses, or explanatory notes.\n` +
`- Output only the piece itself: no introduction, notes or closing remarks.\n` +
`- Preserve paragraph structure and punctuation appropriate to ${config.targetLanguage}.`

// buildUserPrompt: a fiction note alongside FORMAT_NOTES
const FICTION_NOTE = 'Give characters wants that pull against each other; show feelings through what people do and say rather than naming them; end with an outcome that follows from events, with no stated moral unless the topic asks for one.';
// applied when outputFormat is 'Single story', 'Dialogue only' or 'Crosstalk script':
lines.push(`Story note: ${FICTION_NOTE}`);

// length line (js/prompt.js:106), append one clause
`Approximate length: ${wordCount} words — treat this as a firm target: write the full length requested, do not stop early to wrap up quickly. Reach it with substance (scenes, examples, detail), never with recaps, summaries or repetition.`
```

Also change the topic placeholder (`index.html:110`) to an adult example, e.g. `e.g. a night-shift nurse finds a patient's chart has been changed`.

### Item 2: article integrity and structure

**Current** (`js/prompt.js:93`): `'Expository, informational prose. No narrative characters or story arc. Educational register.'`

**Desired:** specific and true; opens with a case; builds; people allowed; supplied facts respected; uncertain specifics omitted rather than announced (Krashen has no chat channel, see [S-14](COMPARISON.md#s-14)).

**Smallest intervention:** replace the note.

```js
'Article':
  'Informational prose, not a story: no invented plot. Open with a concrete case (a specific event, object or person), then explain. ' +
  'Each paragraph adds one new point that builds on the last; real people and examples are welcome. ' +
  'Use the real term for a thing once, then make its meaning clear from context. ' +
  'Write only what you are confident is true: no invented dates, numbers, quotations, studies or names; leave out or write around anything uncertain. ' +
  'If the topic supplies facts or figures, use only those, add no trends or comparisons they do not support, and say plainly in the text what they cannot tell us.',
```

T04 is the discriminating case: the output must not state a rise in ridership, and should say there is no earlier data.

### Item 3: honest completion signals

**Current:** provider functions return text only (`js/llm.js:46, 93, 116`). No reason flag is read. `wordCount` counts the whole response (`js/app.js:87`). No comparison with `config.outputLength`. Empty text is saved with `~1 words`.

**Desired:** truncation, emptiness and shortfall are detected deterministically and shown in the metadata bar. Body words are counted once, the same way in every path. No automatic retry.

**Behavioural contract and pseudocode:**

```js
// js/llm.js: each provider returns { text, truncated }
//   claude:  truncated = data.stop_reason === 'max_tokens'
//   openai:  truncated = data.choices?.[0]?.finish_reason === 'length'
//   google:  truncated = data.candidates?.[0]?.finishReason === 'MAX_TOKENS'
//   text read with optional chaining; if (!text?.trim()) throw new Error(
//     truncated ? 'The model used its whole output budget before writing any text. Try again or choose another model.'
//               : 'The model returned no text. Try again.');
// generateContent() returns { text, truncated }. The Define call site (js/app.js:445) uses .text.

// new pure module js/length.js (Node-testable)
export const SHORTFALL_RATIO = 0.8;               // provisional
export function bodyOf(content)  { /* drop a leading '## '/'# ' title line */ }
export function countWords(body) { /* strip #, list markers, ** and *; count tokens containing a letter or digit */ }
export function assessLength(requested, actual) {
  if (!(requested > 0)) return { ratio: null, short: false };
  const ratio = actual / requested;
  return { ratio, short: ratio < SHORTFALL_RATIO };
}

// js/app.js handleGenerate
const { text: content, truncated } = await generateContent(...);
const wordCount = countWords(bodyOf(content));
const { ratio, short } = assessLength(config.outputLength, wordCount);
persist({ ..., wordCount, truncated, lengthRatio: ratio });
renderContent(content, { ..., notices: [
  truncated && 'Cut off before the end (output limit reached).',
  short     && `Shorter than requested: ${wordCount} of ${config.outputLength} words.`,
].filter(Boolean) });
// File → Open (js/app.js:754) uses countWords too.
```

`renderContent` gains an optional `notices` array rendered as a `role="status"` line in `#content-metadata`. Existing callers that pass no notices are unaffected.

### Item 4: dialect wording, dialogue punctuation, turn paragraphs

**Current** (`js/prompt.js:15`): "Vocabulary and expressions must be distinctly Mexican **throughout**… **Include characteristic exclamations**: ¡híjole!, ¡ándale!, ¡no manches!, ¡qué onda!…"

**Desired:** consistent Mexican usage. Slang lives in dialogue, sparingly. Restraint at A0–A2 and in articles. Raya dialogue, one turn per paragraph.

**Smallest intervention:**

```js
Mexican:
  'Mexican Spanish. Use Mexican vocabulary and usage consistently (e.g. carro, celular, platicar, ahorita, ¿mande?); ' +
  'tú for informal and usted for formal address; no vosotros and no Peninsular vocabulary (vale, tío as slang, coger in neutral sense). ' +
  'Colloquial slang and exclamations (órale, chido, neta, güey, ¡híjole!, ¡no manches!) belong in informal dialogue, used sparingly.',

// buildSystemPrompt, after the dialect line, conditional
if (['A0', 'A1', 'A2'].includes(config.cefrLevel) || config.outputFormat === 'Article') {
  // keep regional forms; keep narration free of slang and idioms
  '- Keep narration free of slang and idioms; at most an occasional regional expression in dialogue.'
}
// Output Requirements (Spanish targets only, see D-046)
`- Mark dialogue with the raya (—), one speaker turn per paragraph, with a blank line between paragraphs.`
```

`buildSystemPrompt` currently receives only `config`, which already contains `outputFormat`, so no signature change is needed. Apply the same "forms always, slang in dialogue" pattern to Rioplatense and Castilian. Keep voseo and vosotros mandatory, because they are grammar, not slang.

### Item 5: renderer fixes in one place

**Current:** `renderBlock` is duplicated (`js/display.js:77–98`, `js/export.js:14–31`). `# X` → `<p># X</p>`. `- Hola —dijo Ana.\n- ¿Qué pasa? —preguntó Luis.` → `<ul>` (Observed).

**Contract:**

- Move `renderBlock` and `inlineMarkdown` to one module (e.g. `js/markdown.js`) imported by both. Pure refactor first, existing tests green.
- Add `# ` → `<h2>` (the title is already `<h1>`).
- Before the bullet-list branch: if every line starts with `- ` or `– ` **and** some line contains ` —` or begins `- ¿`/`- ¡`, emit one `<p>` per line with the leading hyphen replaced by `—`.
- Re-check `buildApgWebExport` stripping on the same fixtures ([L-15](COMPARISON.md#l-15)).

---

## 4. Protection list

| Strength / intentional difference | Why keep | Regression check |
|---|---|---|
| No chat channel, so no spoilers ([D-001](COMPARISON.md#d-001)) | Structural guarantee SF can only request | Any future suggestion or plan call shows no plot (manual review) |
| Form with per-profile defaults, zero questions ([D-003](COMPARISON.md#d-003), [D-010](COMPARISON.md#d-010)) | Fast, no setup calls | `tests/profiles.test.js` stays green |
| Deterministic config validation ([L-16](COMPARISON.md#l-16)) | Invalid level or cap never reaches the model | `tests/config.test.js`; add length bounds (B2) |
| A0 and the frequency cap with override ([L-01](COMPARISON.md#l-01), [L-02](COMPARISON.md#l-02)) | A finer difficulty ladder than SF | Prompt test: A0 build contains "3–5 words"; non-C2 builds contain "restrict to the N most common" |
| Preterite + imperfect at A2 ([D-041](COMPARISON.md#d-041)) | Correct for Spanish aspect | Prompt test: the A2 description contains "imperfecto" |
| Detailed dialect grammar: voseo, vosotros ([D-011](COMPARISON.md#d-011)) | Authenticity | Prompt tests for Rioplatense "vos tenés" and Castilian "vosotros" persist after item 4 |
| Extra formats and narrative person ([L-03](COMPARISON.md#l-03), [L-04](COMPARISON.md#l-04)) | Speech-pattern practice | Existing prompt tests; the item 1 fiction note must not be added to Article |
| No inline translations (C02a, MATCH) | Single-language page | Existing test asserting the prohibition line |
| Define: lemma, context-only rule, cache, Re-check ([D-037](COMPARISON.md#d-037)) | Krashen's core lookup | 55 prompt tests + 8 cache tests unchanged |
| Emphasis rendering ([D-031](COMPARISON.md#d-031)) | Richer than SF's reader | Display test for `**bold**` |
| Exports and round trip ([D-058](COMPARISON.md#d-058), [L-15](COMPARISON.md#l-15)) | Library portability, apg-web | Export/import/apg-web tests; new display/export parity test |
| Token budget scaling ([L-14](COMPARISON.md#l-14)) | Fixed the 2026-07 length bug | `tests/llm.test.js` budget tests |
| Prompt debug panel ([L-13](COMPARISON.md#l-13)) | Lets Jeff audit every change below | Manual: the panel shows the new wording after generation |
| "Firm target" length wording ([D-039](COMPARISON.md#d-039)) | Fixed real under-delivery | Keep the clause; the anti-padding clause is appended, not substituted (prompt test asserts both) |

**SF instructions that should stay out of Krashen**, and why:

| SF instruction | Why it stays out |
|---|---|
| The five-question interview and "one follow-up" | The form is better for a single repeat user |
| Chat-language rules | No chat |
| `story.md` lifecycle, `[continues]`, `Type continue.` | Krashen renders directly |
| Cover generation | No cover UI |
| "Bold and italics are dropped, don't rely on them" | Krashen renders them |
| SF's A2 "simple past" | Krashen's aspect policy is better for Spanish |
| SF's C2 "no constraint at all", as a blanket rule | Krashen's experiment B11 should decide |
| "Say what you are not sure about in the chat" | Krashen has no channel; omit or write around instead |
| Chapters for parity's sake | Only if the series feature is wanted on its own merits |

---

## 5. Test plan

Use the existing Vitest suite. Pure modules may also use the Node CJS runner (`tests/run.js`). The pre-existing state is 333 + 32 passing.

**Word-count convention** (for D-049, D-059): count tokens in the body only. Exclude the first title line (`#`/`##`), heading markers, list markers (`-`, `*`, `+`, `1.`) and emphasis markers. Count a token only if it contains a letter or digit, so `—` alone is not a word. Hyphenated words count as one. Names count as words. The count is a length measure, not a vocabulary measure.

| Layer | Input | Expected | Failure signal |
|---|---|---|---|
| `prompt.test.js` | Every level | No CEFR description contains `Topics:` | A string match |
| `prompt.test.js` | Default config | Output Requirements contains "adult", "brief", "concrete", "Output only the piece" | A missing line |
| `prompt.test.js` | Single story / Article | Story note present / absent; Article note contains "no invented dates, numbers" and "use only those" | Note on the wrong format |
| `prompt.test.js` | Any length | Length line contains both "firm target" and "never with recaps" | Either missing |
| `prompt.test.js` | Mexican × {A1, Article, B2 story} | "Keep narration free of slang" present for A1 and Article, absent for B2 story; raya line present for Spanish | Wrong gating |
| `prompt.test.js` | `targetLanguage: 'French'` (after B8) | No "Spanish", "Pretérito" or "raya" | Spanish leakage |
| `llm.test.js` | Mock Claude `stop_reason:'max_tokens'`, OpenAI `finish_reason:'length'`, Google `finishReason:'MAX_TOKENS'` | `truncated: true`; normal stop gives `false` | Flag wrong |
| `llm.test.js` | Mock empty text / missing `parts` | Throws the plain-language message, not a `TypeError` | Raw JS error |
| `length.test.js` (new) | `countWords` on T08 fixture; `''`; list-only block | 29; 0; item words only | Off-by-title |
| `length.test.js` | `assessLength(700, 559)`, `(700, 560)`, `(700, 700)`, `(0, 10)`, `(-5, 10)` | short=true (0.7986); false (0.8); false; ratio null; ratio null | Boundary error |
| `display.test.js` | `# Sección` | `<h2>Sección</h2>` | Literal `#` |
| `display.test.js` | T08 hyphen dialogue block | Two `<p>` starting with `—` | `<ul>` |
| `display.test.js` | `- leche\n- pan`; `- ¿Dónde?\n- ¿Cuándo?` (Q&A list) | `<ul>`; **decide** whether to keep as `<ul>` (guard test documents the choice) | Silent behaviour change |
| `display.test.js` | `renderContent(..., { notices: ['Cut off…'] })` | Notice in `#content-metadata`, `role="status"` | Missing notice |
| Parity test | Same fixture via display and export renderer | Identical HTML body | Divergence |
| `export/import.test.js` | Topic `"a\nb"` and `say "hi"` | Round trip returns flattened topic and the quote preserved | `parseKrashenMarkdown` → `null` |
| `config.test.js` | Length 49, 50, 3000, 3001, NaN | Reject, accept, accept, reject, reject | Bounds wrong |
| `apgWebExport.test.js` | Raya dialogue paragraphs, `# ` heading | Sentences emitted with no `#` or `—` artefacts | Stray symbols |

**Judgments that need readers** (not deterministic): adult interest, premise fidelity, naturalness, slang density "feel", factual restraint. See §6. A readability score, word list or self-check cannot certify CEFR level, and none is proposed as proof.

---

## 6. Future evaluation protocol (proposed, not run)

**Design.** Blinded paired comparison, current versus revised prompt, **one change at a time** (items 1, 2 and 4 separately; B6 and B11 later). Hold constant: provider and model version (record the exact ID), temperature (provider default, as in production), output budget, level, cap, dialect, length (700), and topic. Fiction and articles are evaluated separately.

**Cases.** Fiction: T01 (A1), T02 (A2), a B1 premise, and a deliberately childlike control (the T06 monkey fable, which should *stay* a fable). Articles: T03 (A2), T04 (B1), and one well-known factual subject at A2. Run **3 independent samples per case per arm**, keep every sample including failures, and randomize left/right order. The rater (Jeff) does not know which arm is which; a script shuffles and keeps the key.

**Scores (1–3 with anchors; provisional):**

| Dimension | 1 (low) | 2 | 3 (high) |
|---|---|---|---|
| Engagement (adult) | Would stop reading; childlike or nothing at stake | Readable, mild interest | Wants to know what happens or learns something non-obvious |
| Comprehensibility at level | More than 1 unknown word per sentence, or tenses beyond level | Occasional stretch, inferable | Smooth at level, new words clear from context |
| Naturalness | Stilted, translated-sounding or slang-saturated | Mostly natural | Reads like a native writer at that register |
| Premise fidelity (fiction) | Premise changed or dropped | Kept, with drift | Every specified element present and central |
| Continuity (fiction) | Contradictions | Minor slip | None |
| Factual support (articles) | Any invented number, date, quote or name, or an unsupported trend (T04) | Vague but not false | Specific and either well-known or drawn from the supplied facts |
| Contextual clues | Hard words unsupported | Some support | Each above-level word inferable |
| Lookup burden | Count of Define lookups needed per 100 words (measured while reading) | | |
| Padding | Count of recap or summary paragraphs | | |

Also record latency, input/output tokens from provider usage when available, `lengthRatio`, and `truncated`.

**Decision rule (provisional).** Adopt the revised arm if its mean engagement (fiction) or factual-support (articles) score is higher by at least 0.5, with no dimension lower by more than 0.3 on average. **Unacceptable regressions, regardless of gains:** any invented statistic in T04; the T06 fable losing its fable form; mean comprehensibility below 2 at A1; mean `lengthRatio` falling below 0.8. With n = 3 per cell this is a screening test, not significance testing, so repeat any borderline result with three more samples.

---

## 7. Open questions

| # | Question | Why it matters | Smallest artifact or decision needed |
|---|---|---|---|
| 1 | Are adult and complex subjects at A0–A1 actually wanted, or are simple subjects sometimes deliberate for absolute-beginner comfort? | Decides how strongly item 1 is worded | Jeff's call. Optionally a toggle "keep subjects simple". |
| 2 | Is Krashen Spanish-only in practice? | Decides B8: gate Spanish-specific text or build language-keyed descriptions | Product decision; then align `README.md:8` |
| 3 | Does the default model truncate or return empty at the 2048-token floor? | Decides urgency of item 3 and B7 | One sanitized 700-word response JSON (usage + finish reason) per default model |
| 4 | Should Krashen read SF-produced books? | Decides B24 | Product decision |
| 5 | Is a series or chapters feature wanted on its own merits? | Decides whether S-03, S-06, S-20–S-22, D-020, D-052 and G-06 become live | The pending PLAN design pass (`docs/PLAN.md:749–755`) |
| 6 | Why does C1 demand "density at every turn"? | B11 could undo a deliberate fix | Any note or sample that motivated the wording (not in DECISIONS) |

---

## 8. Limitations and confidence

- **No live generation.** Every claim about how prompts change prose is Inferred and listed as an evaluation target ([U-02](COMPARISON.md#u-02)). Request contents are Observed. Reader outcomes are not.
- **Orchestration not executed.** `js/app.js` needs a DOM and is untested by design (`README.md:113`). Its behaviour, including the empty-content word count and the absence of reason checks, comes from source reading plus executed fragments of the same expressions.
- **Provider internals unknown.** Reasoning-token accounting, provider-side system prompts and safety rewriting could alter effective requests ([U-01](COMPARISON.md#u-01)).
- **SF is a request, not an implementation.** SF's importer and its compliance rates are Declared or Unknown ([U-03](COMPARISON.md#u-03)). Where this report says "SF advantage", it means SF *asks for* the better behaviour, not that SF achieves it.
- **Confidence:** high for the structural and deterministic findings (truncation, counting, rendering, round trip, non-Spanish leakage, model-constant drift). Medium for the prompt-content findings (D-006, D-035, S-13), where the mechanism is certain and the effect is plausible but unmeasured. Low for the experiments (B6, B11, B16, B17).

**Files produced:** `sf-audit/REPORT.md` (this file), `sf-audit/COMPARISON.md`. Scratch capture scripts live outside the repository in the session scratchpad and are not part of the deliverable.
