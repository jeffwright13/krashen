# Krashen — Decision Log

_One entry per meaningful architectural or design choice. Format: date, decision, rationale._

_Order: newest first, including within a date. To add an entry, insert it and a `---` line after it just above the first `## ` heading below._

_Entries are immutable once written, with one exception: when a later decision overturns an entry, add one line under its heading, `**Superseded by:** <date> — <title>` (or `**Superseded in part by:**`), and change nothing else. Refer to other entries by date and title, not as "next" or "above"._

---

## 2026-12-15 — Prompt rewrite: level limits language, not subject; craft, factual and slang rules
**Decision:** `js/prompt.js` adopts a revised form of the wording proposed in `sf-audit/REPORT.md` §3 items 1, 2 and 4. (1) The reader is an adult and the CEFR level limits the language, never the subject; the A1 and A2 descriptions no longer list topics. The piece keeps what the topic specifies, uses a few concrete details, and reaches its length without recaps. A1 and A2 ask for short sentences. (2) Story formats get a craft note: conflicting wants, closeness to one character, key moments in dialogue, no stated moral, and, at A0–A2, feelings named plainly. (3) Articles are plain, friendly explanations that open with something concrete, add one point per paragraph, and contain no invented facts. (4) Slang belongs in informal dialogue, two or three expressions per piece; narration at A0–A2 and in all articles has none. Voseo and vosotros stay mandatory because they are grammar. Every format's description is now sent to the model, and narrative person only for Single story (issue #13, prompt half).
**Rationale:** Comparing Krashen with Simply Fluent's prompt showed that Krashen tied level to childlike subjects ("Topics: self, family, immediate surroundings") and demanded slang "throughout", even in A1 narration and articles. **The audit's own wording lost its first comparison.** `evals/generate.js` produced the same six requests, three times each, with the old and new prompts, and the maintainer read three blind pairs in English translation: the old prompt won two and the third was undecided. Across all 36 pieces, the new stories had about a quarter less dialogue, sentences were longer at every level, and slang vanished even from dialogue. "Show feelings rather than naming them" turned beginner stories into reports. It did remove stated morals and guessed causes, so those rules stayed. This entry describes the revision, whose wording was chosen after reading those pieces, so a win on the same topics is weaker evidence than one on new topics. All the changes are compared at once rather than one at a time as REPORT §6 proposes, so a difference can't be credited to any single rule; that was accepted to keep the reading manageable. C1/C2 wording, the Spanish-only level descriptions (D-046) and the form's narrative-person control are unchanged.

---

## 2026-12-15 — Every request gets 4096 extra output tokens for hidden reasoning
**Decision:** `estimateMaxTokens()` (`js/llm.js`) keeps its writing share (`words × 2.2 + 300`, between 2048 and 8192) and adds a fixed `REASONING_TOKEN_ALLOWANCE` of 4096. The limit sent is therefore 6144 for Define and short pieces, about 11,000 for the 3000-word maximum, and never more than 12,288. It applies to all three providers.
**Rationale:** Reasoning models count hidden reasoning against the output limit. Captured `gpt-6-luna` runs spent 324, 660 and 1023 tokens on reasoning for short pieces. The old 2048 minimum also covered the default 700 words, which need very roughly 1050 tokens to write, so a run like the third would not fit. The allowance is a fixed addition rather than a higher minimum, because a higher minimum would leave long pieces with no room for reasoning. Whether reasoning grows with length is unknown. 4096 is four times the largest figure seen: a judgement from three runs, not a measured limit. Issue #12 had left this until truncation data existed; it was brought forward because the detection change only reports the failure, while this prevents most of it. Only tokens used are billed, so normal runs cost the same, but a runaway reply can now cost more. One trade-off: a model override whose own output limit is below 6144 (some older models stop at 4096) is now rejected by its provider on every request, where before only long pieces were. No default model is affected.

---

## 2026-12-15 — Empty replies are errors; cut-off pieces are kept and labelled
**Decision:** `generateContent()` (`js/llm.js`) resolves to `{ text, status, hitTokenLimit, reasoningTokens }` instead of a string. `status` is `complete`, `truncated` (text, but the provider stopped it early) or `empty` (no text). An empty reply is an error: nothing is saved or counted toward words read, and when the token limit was hit with reasoning tokens reported, the message says the allowance went on hidden reasoning. A truncated piece is shown, saved and counted, with a notice above it; `truncated: true` is stored on the entry, so the notice returns from History and after a reload, and History labels it "cut off". A Define lookup that is empty or truncated shows an error and is not cached. The `.md`, `.html` and apg-web exports are unchanged.
**Rationale:** Issue #12; audit D-051 and G-08. The providers' stop reasons were never read, so a blank page was saved as "~1 words" and a piece could end mid-sentence with no warning. Each provider lists its *normal* stop reasons, and any other reason counts as cut off. That way content filters, and reasons added later, show up instead of passing as complete. A missing reason counts as normal. Partial text is kept because it has been paid for and is still readable. Nothing retries automatically, because a retry is another paid request. Comparing the delivered length with the requested length (D-059) is a separate change.

---

## 2026-12-15 — Decision log is newest first, with "Superseded by" markers
**Decision:** This log is ordered newest first. Entries stay immutable, except that an overturned entry gets one added line under its heading naming the entry that supersedes it. Markers were added to the three entries that a later entry explicitly says it supersedes, wholly or in part: 2026-05-26 (LLM model constants), 2026-06-15 (HTML export) and 2026-06-19 (Define scope-creep fix). No other entry's text changed.
**Rationale:** The log had drifted into a mix of both orders. Opening the file should show current thinking, and a reader should meet the current rule before an obsolete one. The marker covers what order alone can't: someone who lands on an old entry from a search sees that it no longer holds. Oldest first was the alternative; it reads as a story and makes adding entries a plain append. Its other advantage is that references such as "see the next entry" point the right way, which Devin raised in review of PR #17; referring to entries by date and title avoids that. The 2026-10-15 "OpenAI default moved" entry has one such reference, left as written: it means the 2026-10-15 "OpenAI Define drops temperature" entry.

---

## 2026-12-14 — Sentence-length ceiling belongs to Language and Level
**Decision:** `buildSystemPrompt()` places the optional `- Maximum sentence length: N words` line inside the existing `## Language and Level` section, immediately after the vocabulary-cap line. The line's wording is unchanged, and no new heading is added.
**Rationale:** The ceiling was previously appended as a blank-line-separated part with no `##` heading, making it the only heading-less section in the system prompt. It constrains level-appropriate output in the same way as the CEFR and vocabulary-cap lines, so `## Language and Level` is the natural grouping; a dedicated heading would add a whole section for one bullet without improving the model instruction.

---

## 2026-12-14 — Default provider models centralized in DEFAULT_MODELS
**Decision:** `js/config.js` exports `DEFAULT_MODELS` as the single source of truth for provider defaults. `js/llm.js` uses it for blank-model generation fallbacks, `js/storage.js` uses it for stored settings defaults, and `js/app.js` uses it for the model-field placeholders; the duplicate constants and maps were removed.
**Rationale:** The Claude fallback had drifted to `claude-opus-4-5` while the rest of the app assumed `claude-opus-4-8`. Centralizing the values prevents the request path, stored defaults, and UI placeholders from disagreeing again. `js/config.js` already holds shared defaults and imports nothing, so it can be used by all three modules without an import cycle. The `index.html` model-field tooltip examples were checked and remain accurate. This supersedes the 2026-05-26 decision to pin provider models as module-level constants in `js/llm.js`.

---

## 2026-12-14 — Dialogue: target-language punctuation in the prompt, a narrow renderer safety net
**Decision:** Two parts. (1) **Prompt.** `buildSystemPrompt()` (`js/prompt.js`) adds a dialogue rule to its Output Requirements. For most formats it reads: "If there is dialogue, use the dialogue punctuation of printed ⟨target language⟩ fiction, one speaker turn per paragraph. Never start a line of dialogue with a hyphen (-)." **Crosstalk script** and **Q&A** mark turns with labels, so for them the rule is instead: "Keep the speaker labels this format uses for each turn. Never start a line of dialogue with a hyphen (-)." (2) **Renderer.** In `renderBlock()` (`js/markdown.js`), a block made only of `- ` lines renders as one `<p>` per line, hyphen kept, instead of a `<ul>`, when it looks like dialogue. It looks like dialogue if it is a single line, if any line has a dialogue tag (whitespace then `—`, `–` or `-` glued to a letter, as in `—dijo` or `-dijo`), or if any line opens with `¿` or `¡`. Everything else renders as before, including lists that use a spaced dash (`Madrid — la capital`), numbers such as `-5`, hyphenated words, lists of quoted sayings, and `*`/`+` lists.
**Rationale:** When a model writes dialogue with a leading hyphen, the renderer showed it as a bulleted list (`sf-audit/COMPARISON.md` D-029). The audit proposed naming the raya (D-036). The maintainer pointed out that the dash is not a universal convention and that in English prose a dash looks like machine writing. The dialogue dash is in fact standard in Spanish, Portuguese, Catalan, French, Italian, Russian, Polish, Swedish and others, while English, German and Dutch use quotation marks. So the prompt names no specific mark. It asks for the target language's printed-fiction convention, which needs no per-language gate and stays correct for every target language; Spanish pieces will get the raya or `«…»`. A plain-hyphen fallback was rejected: the target language is always set (`validateConfig()` rejects blank), and a leading hyphen is exactly what caused the bug. The renderer keeps the model's hyphen rather than swapping in a raya, because it does not know the language and should not rewrite text.
**Review (PR #10, Devin):** The first version of the renderer rule had four gaps, all fixed in the same PR. It missed `-dijo` (the tag pattern only allowed `—`/`–`). It required *every* line to open with `¿`/`¡`, so a normal question-and-answer exchange stayed a list. It let one-turn-per-block dialogue (what the prompt now asks for) mix one-item bullets with paragraphs, hence the single-line rule. And it counted quote marks, which mostly catch lists of quoted sayings, so those were dropped. Devin also suggested checking Crosstalk script output, since the rule sits in the shared system prompt. Looking into it showed that the printed-fiction wording contradicts Crosstalk script's labelled turns (and Q&A's), hence the per-format wording. Accepted false positives: a hyphen list where some item is a question, or a deliberate one-item hyphen list, now renders as paragraphs. Both read correctly and are rare in generated prose. The apg-web export is unchanged: it already narrates each hyphen line as its own sentence.

---

## 2026-12-14 — A `# ` heading in the body renders as `<h2>`
**Decision:** `renderBlock()` (`js/markdown.js`) now renders a block starting `# ` as `<h2>`, so the reader and the `.html` export show it as a heading rather than the literal text `# Capítulo 2`. The apg-web export's block detection (`js/apgWebExport.js`) now strips `# ` as well as `##`–`####`, so the heading is narrated without the `#`. A `#` with no following space (`#hashtag`, `#1 en ventas`) and `#####` or deeper stay literal, as before.
**Rationale:** Models sometimes use a level-1 heading for chapters or sections in longer pieces; Simply Fluent's prompt asks for exactly that (`sf-audit/COMPARISON.md` D-027). In Markdown `# ` marks a heading, not a comment, so showing the raw `#` was a rendering gap, not a way of hiding content: the line is visible either way. The piece title is already the page's `<h1>`, so a body `# ` goes one level down. It then looks the same as a body `## ` (both `<h2>`), which is acceptable because a piece rarely uses both. Mapping `#` → `<h2>`, `##` → `<h3>` and so on was rejected, because it would change how every existing `##` subheading renders. A `# Title` on line 1 is still not recognised as the title; it now displays as a heading at the top of the body, which is better than today's literal text. Recognising it as the title is backlog B3. The renderer is shared since PR #6, so one change covers both the reader and the export; the parity test fixture now includes a `# ` heading.

---

## 2026-12-14 — One shared markdown renderer for the reader and the HTML export
**Decision:** `escapeHtml`, `inlineMarkdown` and `renderBlock` move into a new module, `js/markdown.js`, unchanged. Two helpers join them there: `splitTitleBody`, which replaces `parseTitleBody` in `js/export.js` and the inline title split in `renderContent()`, and `renderBodyBlocks`, which splits on blank lines and renders each block. `js/display.js` and `js/export.js` import from this module instead of keeping their own copies. The module touches no DOM, so it is unit-tested directly (`tests/markdown.test.js`). A parity test renders one fixture through both `renderContent()` and `exportPieceAsHTML()` and requires the same body elements. Temporarily changing the export path made it fail. This supersedes part of the 2026-06-15 entry "HTML export added" ("implemented directly in `export.js` rather than imported from `display.js`, keeping the modules independent"): the modules now depend on a shared leaf module, not on each other.
**Rationale:** The two copies were identical apart from blank lines, so the reader and the export matched only as long as every edit was made twice. The upcoming renderer fixes would otherwise have to be written twice: `# ` headings (D-027) and hyphen-led dialogue that renders as a bulleted list (D-029). Simply Fluent audit, `sf-audit/COMPARISON.md` D-058. A DOM-free leaf module keeps the original goal of `export.js` not depending on `display.js`, and it makes the rules testable without jsdom. One behaviour change was found and kept. The old split returned the title line again as the body when a response was nothing but `## Title` with no newline (`slice(firstNewline + 1)` with `firstNewline === -1` is `slice(0)`), so the title appeared twice, as `<h1>` and `<h2>`. `splitTitleBody` returns an empty body. `js/apgWebExport.js` keeps its own title split and markdown stripper for now; it produces plain text, not HTML, and switching it is a separate change. `escapeHtml` still does not escape quotes; its new comment says it is for text content only, which is how every caller uses it.

---

## 2026-12-14 — GitHub Actions moved to Node 24 releases; tests run on Node 22
**Decision:** `deploy.yml` (and `ci.yml`, bumped in PR #3) now use `actions/checkout@v7`, `actions/setup-node@v7`, `actions/configure-pages@v6`, `actions/upload-pages-artifact@v5` and `actions/deploy-pages@v5`, all of which run on Node 24. The Node version used to run the tests moves from 20 to 22, and the README prerequisite becomes Node.js 22+.
**Rationale:** GitHub deprecated Node 20 for actions and was already forcing the v4-era actions onto Node 24, with a warning on every run. Node 20 itself reached end of life in April 2026. Node 22 matches the maintainer's machine, so CI and local runs use the same major version. `upload-pages-artifact` v4+ leaves dotfiles out of the deployed site. Krashen serves none (only `.gitignore` is affected), so the change is harmless, and it even keeps repo metadata off the public site. The deploy workflow only runs on pushes to `main`, so its new action versions are verified by the first deploy after merge, not by the PR.

---

## 2026-12-14 — Changes reach main through reviewed pull requests; CI runs tests on every PR
**Decision:** From now on, every change goes to `main` through a pull request instead of a local merge. Devin reviews each PR, and its comments are addressed in follow-up commits on the same branch. The maintainer decides when to merge. A new `.github/workflows/ci.yml` runs `npm test` (Node 22, as in `deploy.yml` after the Node 24 actions update) on every pull request to `main`, so each PR shows a pass/fail check beside the review. Pushes to `main` are not re-tested by CI, because `deploy.yml` already runs the suite before deploying. Branch protection is not enabled yet. The local `pre-commit` hook (`npm test`) stays as a fast first check.
**Rationale:** Krashen is a public repository, and until now changes were merged locally with no review record. The same flow has worked in `dreaming-tools` (Devin reviews; DECISIONS records outcomes such as "After Devin's review of the spec (PR #50)…"). A test check on each PR lets the reviewer and the maintainer see that the suite passes without running it. The changes merged directly on 2026-12-14 (Simply Fluent audit docs, frontmatter escaping, length validation) get a one-off retrospective review in PR #2. That PR is opened from `main` into a branch pinned at `7dec4db`, so GitHub shows exactly that day's diff, and it is closed without merging. Branch protection (require a PR and a passing `Test` check) is deferred until the flow has run on a few PRs, to avoid locking out quick fixes while it settles.

---

## 2026-12-14 — Output length must be plain digits from 50 to 3000; anything else is rejected
**Decision:** New `parseOutputLength(raw)` in `js/config.js` accepts only a trimmed string of digits and returns `NaN` for anything else. `readConfig()` (`js/app.js`) uses it in place of `parseInt(...) || 700`. `validateConfig()` now rejects any length that is not an integer from `OUTPUT_LENGTH_MIN` (50) to `OUTPUT_LENGTH_MAX` (3000), with the message "length must be a whole number from 50 to 3000 (digits only)". The field stays a text input, and its tooltip now says digits only.
**Rationale:** The old parsing misread plausible input without telling anyone: `1,500` became a 1-word request, `12abc` became 12, blank or `abc` silently became 700, and `-5` or `5000` reached the prompt (`sf-audit/COMPARISON.md` D-014). Three choices were made with the user. (1) **Reject rather than clamp**: silently turning 5000 into 3000 is the same kind of surprise being removed. (2) **Plain digits only**: thousands separators are not accepted, because `,` and `.` mean different things in different locales, and an error message is cheap to act on. (3) **Keep `type="text"`**: browsers handle commas in `type="number"` fields inconsistently, so validation lives in one testable place instead. Blank is now an error, where it used to fall back to 700. The field ships with `value="700"`, so blank only happens when the user clears it.
**Verified:** 24 new tests in `tests/config.test.js` (`parseOutputLength` on digits, whitespace, `1,500`, `1.500`, `12abc`, `abc`, `-5`, `+700`, `7.5`, `1 500`, blank, non-string; `validateConfig` boundaries 49/50/3000/3001, 0, −5, NaN, 7.5, and the message text). Full suite: 365 Vitest + 32 Node tests passing. `readConfig()` is DOM-bound and untested, as before (`README.md`).

---

## 2026-12-14 — Markdown frontmatter values are flattened and escaped on export
**Decision:** `pieceToMarkdown()` (`js/export.js`) now writes every frontmatter value on one line. `flattenValue()` collapses whitespace runs, newlines included, to single spaces. The quoted fields (`topic`, `date`) also go through `quoteValue()`, which escapes `\` and `"` with a backslash. `unquote()` in `js/import.js` reverses the escaping. A missing topic is now written as `""` instead of the literal string `undefined`.
**Rationale:** The Topic field is a multi-line `<textarea>`, and the topic was interpolated raw. A topic typed with Enter put a newline inside the frontmatter, `parseKrashenMarkdown()` rejected the block, and File → Open showed the raw frontmatter as reading text with no metadata restored (found in the Simply Fluent audit, `sf-audit/COMPARISON.md` D-025). We flatten on export rather than block newlines at input: that is the narrowest change, and it also fixes topics with newlines already stored in History. The library Markdown export shares `pieceToMarkdown()`, so it is fixed too. Backslash escaping (rather than, say, swapping `"` for `'`, as the Define prompt does) keeps the topic text exact through the round trip. Files saved before this change still parse: they contain no backslash escapes, and raw inner quotes were already tolerated because `unquote()` strips only the outer pair. The one theoretical exception is an old topic containing `\"` or `\\`, which would lose a backslash. That case is not worth a format version marker.
**Verified:** 8 new tests (`tests/export.test.js`: flattening, escaping, one line per field; `tests/import.test.js`: round trips with newlines, quotes and backslashes, body and title intact, legacy unescaped quotes). Full suite: 341 Vitest + 32 Node tests passing.

---

## 2026-11-01 — File → Open parses Krashen's own .md export
**Decision:** The Display handler runs loaded/pasted text through `parseKrashenMarkdown()`, the inverse of `exportPieceAsMarkdown()`. When it recognises a leading frontmatter block, the frontmatter and `# Title` line are stripped from the body, and topic, CEFR, dialect and date are restored. The History entry gets a partial `config` (`{ cefrLevel, targetDialect }`) rather than `null`, so re-exporting keeps those values. The entry is still `source: 'user'` and is added as a new History item; no attempt is made to match it to the History entry it was originally exported from. Word count is recomputed from the body rather than trusted from frontmatter, since it drives words-read. Loading a file now always replaces the title input instead of filling it only when empty.  
**Rationale:** Save → reload didn't round-trip. The frontmatter was shown as a paragraph and `# Title` as literal text, because Open treated every file as plain text. Separately, a title left over from an earlier load silently labelled the new piece. Strict parsing (frontmatter must open on line 1, close with `---`, and contain only `key: value` lines) means a text that just begins with a `---` rule falls through to plain-text handling. A partial `config` is safe because every consumer reads it with optional chaining.

---

## 2026-10-15 — HTML export follows the reader's OS light/dark appearance, CSS only
**Decision:** `exportPieceAsHTML()` (`js/export.js`) now declares `color-scheme: light dark`, gives `body` an explicit light background, and adds a `@media (prefers-color-scheme: dark)` block using Pico v2's dark palette (`#13171f` background, `#c2c7d0` text, `#7b8495` muted, `#202632` border), taken from the CDN stylesheet rather than guessed. The file stays free of JavaScript.  
**Rationale:** An export saved during the day and opened at night was always bright white. The app's own theme code can't be reused: `applyTheme()` only sets `data-theme`, and the colors come from Pico, which the standalone export doesn't load. Two alternatives were rejected. (1) Fixing the export to the app's theme at export time is backwards for this case, since a daytime export would stay light. (2) An in-file light/dark/system toggle needs inline JS and somewhere to remember the reader's choice, and `localStorage` behaves inconsistently across browsers for files opened from disk. The accepted limitation is that a reader whose OS stays in light mode at night still gets a light page.  
**Verified:** `tests/export.test.js` checks the `color-scheme` declaration, the explicit light background, each dark override, and that the output contains no `<script>` or `data-theme`. That last guard caught a real problem during TDD: a palette comment inside the template string mentioned `data-theme` and would have shipped in every export, so it was moved to a JS comment.

---

## 2026-10-15 — OpenAI Define drops temperature when the model rejects it; partly supersedes 2026-06-19
**Decision:** `callOpenAI()` (`js/llm.js`) sends the requested temperature as before. If OpenAI rejects it (an error with `param: 'temperature'`, or a message mentioning `'temperature'`), it retries once without temperature and adds the model to a module-level `openAIModelsRejectingTemperature` set. Later calls to that model in the same page session skip temperature, so the failed request isn't repeated. Unrelated errors are never retried. If the retry itself fails, its error is the one shown.  
**Rationale:** A live smoke test showed `gpt-6-luna` rejects Define's `temperature: 0`: "Unsupported value: 'temperature' does not support 0 with this model. Only the default (1) value is supported." This was chosen together with the user over two alternatives. (1) Never sending temperature to OpenAI is simpler, but it would also drop determinism for any OpenAI model that still supports it, e.g. a custom override. (2) Detecting reasoning models by name breaks whenever OpenAI changes how it names models. The retry needs no model list, keeps `temperature: 0` everywhere it's accepted (Claude, Gemini, compatible OpenAI models), and costs at most one rejected request per model per session. The memory is session-only, not persisted, so it can't go stale if a model later gains temperature support.  
**Consequence:** For OpenAI Define on `gpt-6-luna`, the variance-control half of the 2026-06-19 "Option B" decision no longer holds. Repeated lookups of the same selection may translate differently. The prompt-scope half (context is sense-disambiguation only) still applies. If variance proves to be a real problem on Luna, switching the Define default to another provider, or lowering Luna's `reasoning_effort`, are the levers left to try. Neither has been evaluated.

---

## 2026-10-15 — OpenAI default moved from gpt-4o to gpt-6-luna; retired IDs migrated on read
**Decision:** `OPENAI_MODEL` (`js/llm.js`), `DEFAULT_SETTINGS.models.openai` (`js/storage.js`), the model-field placeholder (`js/app.js`) and the tooltip (`index.html`) now use `gpt-6-luna`. `getSettings()` also passes its merged result through `migrateRetiredModels()`, which replaces a stored OpenAI model matching `/^gpt-4(o|\.1)(-mini)?(-YYYY-MM-DD)?$/` (case-insensitive, trimmed) with the current default.  
**Rationale:** OpenAI notified developers on 2026-10-14 that GPT-4o, GPT-4o mini, GPT-4.1 and GPT-4.1 mini will be removed from the API on 2027-01-14, and its deprecations page names `gpt-6-luna` as the replacement. Changing the defaults alone would not have been enough. `setSettings()` persists the whole merged settings object, so every user who ever saved an API key has `models.openai: 'gpt-4o'` stored in localStorage, and that stored value overrides any new default. Migrating on read, rather than in a one-time startup step, keeps it idempotent and inside the existing settings path. The fix is persisted on the next settings write. Fine-tuned IDs (`ft:gpt-4o:...`) and non-retired variants (e.g. `gpt-4o-audio-preview`) are deliberately left alone: silently swapping a fine-tune for a base model would hide that it needs retraining.  
**Token limit field:** A live smoke test showed `gpt-6-luna` rejects `max_tokens` ("Unsupported parameter: 'max_tokens' is not supported with this model. Use 'max_completion_tokens' instead."), so `callOpenAI()` now sends `max_completion_tokens`. This is the current Chat Completions field for all OpenAI models, so custom older model overrides still work. Claude keeps `max_tokens`, which is that API's own field name.  
**Verified live (2026-10-15):** A ~2500-word Generate request returned ~2900 words with no truncation, so reasoning tokens aren't eating into the `estimateMaxTokens()` budget enough to matter at that length. Define failed on `temperature: 0`; see the next entry.

---

## 2026-09-24 — Resizer gets a visible grab-handle pill
**Decision:** `#resizer` gains a `::before` pseudo-element: a centered, rounded pill (36×6px, vertical on desktop, horizontal under the 768px breakpoint) filled with `--pico-muted-color`. The 4px bar itself is unchanged (`--pico-muted-border-color`). The mobile touch hit area (`::after`) grows from ±6px to ±10px.  
**Rationale:** On iPhone (Brave especially, DuckDuckGo somewhat), the divider under Generate was nearly invisible in dark mode — `--pico-muted-border-color` is only a shade lighter than the background, so users couldn't discover the drag-to-resize affordance. Simply brightening the whole bar was rejected because a full-width/full-height high-contrast line is visually heavy on desktop; the pill follows the familiar iOS sheet-grabber convention, signals "draggable" rather than just "border", and uses a Pico token so it tracks light/dark themes automatically. `::before` was free (`::after` already owns the enlarged hit area), and `pointer-events: none` keeps it from interfering with the drag. Hidden in fullscreen mode for free, since pseudo-elements inherit the parent's `visibility: hidden`.

---

## 2026-08-03 — apg-web export built on top of the 2026-08-02 manual-trial decision
**Decision:** Moved from "proposed, not committed" (2026-08-02 entry below) to shipped: an "Export for apg-web (.txt)" button in the File modal, backed by a new pure function `buildApgWebExport(entry, cefrLevel)` in `js/apgWebExport.js`. It strips `entry.content`'s markdown (title line, bold/italic, headings, lists — see the new SPEC.md §3 note on content being lightweight markdown, not plain text) down to narratable sentences, and reformats them into apg-web's `phrase; duration_in_seconds` line format (confirmed against `apg-web/README.md` "Phrase File Format" rather than assumed), with a `*; <duration>` silence line between paragraphs and before the first paragraph. The CEFR-scaled pause table from the 2026-08-02 entry was implemented as-is (A0–C2, A0 mirroring A1), not re-tuned first.
**Rationale:** The decision to build now rather than wait for more listening sessions (as the 2026-08-02 entry suggested) was made explicitly with the user, on the basis that the pause values are isolated to one small table (`PAUSE_TIMING_BY_LEVEL`) and trivially retunable later — building the export doesn't lock in bad numbers so much as give a concrete artifact to retune against. Every identifier (module name, function name, button id/label, downloaded filename `krashen-{slug}-apgweb.txt`) deliberately says "apg-web" rather than "audio," per explicit user feedback, so nothing implies krashen itself processes or generates audio — it only produces a text file for a separate tool to consume. Filenames/durations were verified against apg-web's actual parser (`apg-web/scripts/utils/parser.js`), not just its README example, confirming e.g. that a sentence containing an internal semicolon is parsed correctly (the parser's regex captures everything up to the *last* `; <number>`, not the first `;`).
**Verified:** 13 unit tests in `tests/apgWebExport.test.js` covering pause placement, sentence splitting, markdown stripping, list/heading/hr handling, per-level scaling, and the title-only edge case (which caught a real bug during TDD: `body` computation didn't handle content with no newline after the title line, duplicating the title into the body — fixed before the tests passed). Manually verified end-to-end in-browser: pasted a piece with bold text, a bullet list, and multiple paragraphs, clicked the export button, and inspected the generated blob directly (via a stubbed `URL.createObjectURL`, so no file was actually written to disk during verification) — output matched expectations exactly, including the A2 pause-table fallback for a pasted piece with no `config.cefrLevel`.

---

## 2026-08-03 — Define popup scoped to the mouseup event target, not just the selection anchor
**Decision:** The `mouseup` handler in `js/app.js` now bails out immediately unless the event's own `target` is inside `#content-display`, before it ever reads `window.getSelection()`. Previously it only checked that the *selection's* anchor node was inside `#content-display`, which is not the same thing.
**Rationale:** Selecting text inside a form control (e.g. the Native language `<input>`) never touches `window.getSelection()` — browsers track a form control's own text selection separately from the document `Selection`. So `window.getSelection()` kept returning whatever was last selected in `#content-display`, and any later `mouseup` anywhere on the page — including inside an unrelated input — re-ran the Define lookup against that stale selection, making the popup appear to trigger from fields it has nothing to do with. Checking `e.target` against `#content-display` closes this regardless of what the stale document selection holds. Verified manually: stubbed `window.fetch` to avoid a real LLM call, selected a word in the story text (one fetch call recorded), then selected text inside the Native language input — fetch call count stayed at 1 and the popup was untouched.

---

## 2026-08-02 — Audio narration export: manual trial confirmed working; pause timing should scale with CEFR level
**Consideration (not a build decision):** A generated A1 article was hand-converted to `apg-web`'s `phrase;duration` format and narrated successfully — confirmed the manual workflow from the 2026-07-31 entry actually works end-to-end. Still needs more listening sessions before committing to build. Separately, decided that *if* an export feature is built, pause durations (lead-in, inter-sentence, inter-paragraph) should be derived from the active profile's CEFR level rather than fixed — see SPEC.md §5.1 for candidate values.
**Rationale:** Lower CEFR levels need more real processing time per sentence and paragraph, not just simpler vocabulary — this extends the same i+1 calibration already applied to sentence length and vocab cap (SPEC.md §1) into the audio dimension, rather than introducing a separate "pace" control the user has to set manually. Flagged risk: shorter sentences are already more frequent at low levels, so per-sentence pause and sentence count compound — naive fixed-per-level values could make low-level audio feel padded rather than helpful, so values need tuning by ear against real samples, not derived from a formula alone.

---

## 2026-07-31 — Audio narration export considered; not decided, distinguished from removed TTS scope
**Consideration (not a build decision):** Explored whether generated content could be converted to spoken audio for reading-while-listening reinforcement, using the sibling project `apg-web` (text → mixed/exported audio via OpenAI/Google Cloud/gTTS/Web Speech, with caching) as the candidate downstream tool. Documented as a deferred, unbuilt idea in BRIEF.md ("Deferred") and SPEC.md §5.1.
**Rationale:** The 2026-05-28 decision to drop TTS was about TTS as *primary* content delivery, competing with curated native-speaker CI audio — a fair critique that still holds. This is a different use case: re-exposing content the user already generated and read, already calibrated to their own i+1 vocabulary and topic, in a second modality. No native-speaker audio library has that specific, personalized text, so the "native audio does it better" argument doesn't transfer. Reading-while-listening has general support in the extensive-reading/CI literature (Krashen, Nation, Waring, Chang & Millett) for fluency and retention gains beyond either modality alone, though exact citations weren't verified here. If pursued, the lowest-risk shape is export-only: krashen reformats displayed content into a target tool's input format (e.g. sentence-split text for `apg-web`'s `phrase;duration` format) and offers clipboard/download — no TTS code, API key, or provider dependency enters krashen itself, keeping the "browser-only, no TTS" boundary intact. Not scheduled; needs a manual-workflow trial first to confirm the reinforcement benefit before any code is written.

---

## 2026-07-03 — Define "Re-check" bypasses cache per-lookup, not a global toggle (v5.5.0)
**Decision:** Rather than a session-wide setting to disable Define caching, the fix is a "↻ Re-check" button (`#define-recheck-btn`) inside the Define popup itself, shown once a result renders. Clicking it re-runs the exact fresh-lookup path a cache miss would take — calling the LLM, then **unconditionally overwriting** the cache entry for that `(pieceId, text, context)` key — rather than only calling the LLM without touching the cache. `js/app.js`'s inline fetch logic in the `mouseup` handler was extracted into `fetchDefineResult()` (throws `"No API key set"` uniformly instead of a separate up-front check) and `fetchAndApplyDefine()` (fetch → cache-write → render), so both the cache-miss path and the Re-check click handler are the same code path, not parallel implementations.  
**Rationale:** A global "disable caching" toggle would be easy to leave on by accident and doesn't match the actual complaint shape — a user re-checking a translation isn't rejecting caching as a concept, they want one specific answer redone. Overwriting (not just bypassing) the cache on Re-check matters: without it, a subsequent highlight of the same word would keep serving the old, now-distrusted cached answer, defeating the point of re-checking. Presented as a scoping choice to the user (session toggle vs. per-lookup bypass) rather than assumed; per-lookup was chosen. Verified: a regression-guard unit test in `tests/defineCache.test.js` confirming `set()` overwrites an existing key, plus a manual in-browser check (`fetch` stubbed to return a distinguishable value per call) confirming the sequence hit → hit (no new call) → Re-check (new call, #2) → hit again (now serves #2, proving overwrite not just bypass).

---

## 2026-07-03 — Define lookups cached per piece, in-memory only (v5.4.0)
**Decision:** New `js/defineCache.js` exports `createDefineCache()`, a factory (matching the existing `createKrashenVocab()` DI-friendly pattern in `js/vocab.js`) returning `{ get, set, clear }` over a `Map<pieceId, Map<normalizedKey, result>>`. The key is `(text, context)` — the same two inputs already sent to the LLM for Define — normalized by trim+lowercase and joined with a NUL character (a printable delimiter like `"|||"` could theoretically appear in real selected text or context; NUL cannot). `js/app.js`'s `mouseup` handler checks the cache (scoped by `currentEntry?.id`) before calling `generateContent()`; a hit renders synchronously from the cached result, a miss calls the LLM and stores the parsed `{lemma, translation}` before rendering. The shared rendering/vocab-autosave logic was pulled out of the handler into a new `applyDefineResult()` function so both paths behave identically from the user's perspective apart from the network call itself. The cache is memory-only (no `localStorage`/`sessionStorage`) and keyed only on `(text, context)`, not target/native language.  
**Rationale:** Define already runs at `temperature: 0` (see the 2026-06-19 entry below), making `(text, context)` → result deterministic — a cache hit is therefore guaranteed equivalent to a fresh call, not an approximation. Scoping by piece rather than caching globally is what prevents the same word in a different sense (e.g. "banco" as bench vs. bank) from colliding across unrelated passages. In-memory-only and `(text, context)`-only keying were both deliberate scope cuts made during a scoping conversation with the user rather than oversights: persisting across reloads would need a storage schema, a size/age cap, and invalidation when History entries are deleted, for a benefit (resuming a half-read piece after closing the browser) judged not worth it yet; including target/native language in the key would guard an edge case (changing the language dropdowns mid-session without regenerating) rare enough not to justify the extra key surface. Both are recorded as explicit "not done yet" follow-ups in `docs/PLAN.md` rather than silently absent. Verified with 7 unit tests in `tests/defineCache.test.js` (hit/miss, normalization, polysemy-by-context, per-piece scoping, phrase-length keys, `clear()`) plus a manual end-to-end browser check with `fetch` stubbed, confirming the call count only increments on an actual cache miss and that a new piece doesn't reuse a prior piece's cached answer.

---

## 2026-07-03 — Output-token budget scales with requested word count (v5.3.1)
**Superseded in part by:** 2026-12-15 — Every request gets 4096 extra output tokens for hidden reasoning

**Decision:** `js/llm.js` gains `estimateMaxTokens(targetWordCount)`: `Math.round(targetWordCount * 2.2) + 300`, clamped to a floor of 2048 (the old hardcoded default, preserved when no target is given — e.g. Define lookups) and a ceiling of 8192. `generateContent()` and all three provider functions (`callClaude`/`callOpenAI`/`callGoogle`) gained a trailing `targetWordCount` parameter, applied as `max_tokens` for Claude/OpenAI and `generationConfig.maxOutputTokens` for Google (Google's `generationConfig` is now always sent, not just when `temperature` is set). The story-generation call site in `js/app.js` passes `config.outputLength` through; the Define call site passes nothing, keeping its existing short-response behavior. Separately, `buildUserPrompt()`'s length line (`js/prompt.js`) was reworded from a bare "Approximate length: N words" to add "...treat this as a firm target: write the full length requested, do not stop early to wrap up quickly."  
**Rationale:** Fixes the "requested output length is not honored" bug (`docs/PLAN.md`, noted 2026-07-03: a 2500-word Article request returned ~456 words). Two independent causes, both addressed: (1) Claude's `max_tokens` was hardcoded to 2048 — around a 1400–1600 word ceiling for Spanish — making any request above that structurally unreachable regardless of model compliance; OpenAI/Google had no explicit limit at all, so behavior varied by provider. `2.2` tokens/word (vs. the commonly-cited 1.3–1.5) and a flat overhead were chosen deliberately generous, since undershooting the ceiling silently reproduces this exact bug while overshooting it just wastes an unused token allowance — there's no symmetric cost to erring high. (2) Even 456 words is well under the *old* 2048-token ceiling, so part of the gap was the model itself under-delivering against a plain word-count instruction; the strengthened wording addresses that but — consistent with this project's existing stance on prompt-only fixes (see the 2026-06-20 and 2026-06-19 entries below) — is not guaranteed to fully close the gap on its own. A post-generation length check/retry and sectioned generation for very large requests were considered and deliberately deferred; see the updated PLAN.md entry for what's still open. Regression tests: `tests/llm.test.js` (per-provider token-budget scaling, default-floor and extreme-value-ceiling cases) and `tests/prompt.test.js` (firm-target wording present alongside the word count).

---

## 2026-06-24 — Mobile Configure panel: existing resizer extended to a vertical axis
**Decision:** Below a 768px viewport breakpoint, `#app` switches from a CSS Grid (3 columns) to a flex column, stacking `#config-panel` above `#reading-panel` with `#resizer` between them. The same `#resizer` element now drags vertically on mobile instead of horizontally: `initResizer()` (`js/app.js`) branches on `window.matchMedia('(max-width: 768px)').matches` to decide whether a drag moves `--config-height-mobile` (a new CSS var, default `45vh`, clamped to `[160px, innerHeight - 120]`) or the existing `--config-width`. The mobile height is persisted to its own `localStorage` key (`krashen_config_height_mobile`), separate from the desktop `krashen_config_width`, so the two layouts don't clobber each other's saved size. `mousedown`/`mousemove`/`mouseup` listeners gained `touchstart`/`touchmove`/`touchend` counterparts (reading `e.touches[0]` for coordinates) since iOS WebKit does not reliably fire synthetic mouse events during a continuous touch-drag. `#resizer`'s `aria-orientation` is now toggled (`vertical`/`horizontal`) to match, via a `matchMedia` change listener. `#panel-header`, `#profile-chip`, `#tab-bar`, and `.form-actions` get `flex-shrink: 0` inside the mobile breakpoint so the Generate button and chrome never get visually squeezed when the panel is dragged short — only `.tab-panel` (already `flex:1; min-height:0; overflow-y:auto`) absorbs the shrinkage.  
**Rationale:** This is the "Mobile: Configure panel layout" item from `docs/PLAN.md`'s backlog. Building new mobile-specific resize/persistence code was rejected in favor of reusing the existing desktop divider mechanism on a different axis — same drag-a-handle-and-persist-to-localStorage shape, so the only genuinely new code is the axis branch, the touch listeners, and the CSS breakpoint. Switching `#app`'s `display` from `grid` to `flex` under the media query (rather than overriding `grid-template-columns`/`-rows`) was chosen specifically because it sidesteps a specificity conflict with the existing `#app.fullscreen { grid-template-columns: 0 0 1fr; }` rule — under `display:flex` that property is simply inert, so fullscreen collapse only needed one additional `flex: 0 0 0` rule for mobile rather than reconciling grid-template overrides across breakpoints. No new automated tests were added: `app.js`'s other DOM-wiring IIFEs (theme toggle, provider change, key show/hide, scoped Ctrl-A) are likewise unverified by `tests/*.test.js` and rely on manual in-browser checks, consistent with the project's established split between unit-tested pure logic and manually-verified DOM wiring (see the v1 TDD note in `docs/PLAN.md`). Verified by resizing a desktop browser window to mobile width; real-iPhone verification remains open per the original backlog item's done criteria.

---

## 2026-06-20 — Define popup: multi-line TRANSLATION parsing and viewport clamping
**Decision:** Two unrelated Define-popup bugs fixed together. (1) `parseDefineResponse()` (`js/prompt.js`) used `/^TRANSLATION:\s*(.+)$/m` — `.` doesn't match newlines, so when the model replied to a multi-sentence selection (e.g. a triple-clicked paragraph) with a TRANSLATION spanning more than one line, only the first line was captured, surfacing as "only the first sentence gets defined." Fixed by capturing `[\s\S]+` from `TRANSLATION:` to the end of the string (stripping a trailing ` ``` ` code-fence line if present), and by adding an explicit "write TRANSLATION as a single line, even for multi-sentence quotes" instruction to the system prompt as a belt-and-suspenders measure. (2) `#define-popup` is `position: fixed` and positioned at `selectionRect.bottom + 16`with no clamping; near the bottom of the viewport its height (highly variable — placeholder text, a multi-line translation, an optional base-form line, an optional Save-to-vocab button) could push it past `window.innerHeight`, truncating it with no way to recover it, since `html, body` have `overflow: hidden` — there is no document-level scroll for a fixed element to ever respond to, only the inner `#reading-panel` scrolls. Fixed with a new pure `clampPopupTop(top, height, viewportHeight, margin = 8)` helper in `js/display.js`, called from a `repositionDefinePopup()` wrapper in `js/app.js` after every DOM mutation that can change the popup's height (initial show, "No API key set", translation + base-form render, Save-button append, error message). `#define-popup` also gained `max-height: min(70vh, 420px); overflow-y: auto;` as a safety net for translations too long to fit even at the top of the viewport.  
**Rationale:** Both bugs were found via manual testing of the prior Define scope-creep fix (the multi-sentence-translation behavior the temperature/prompt fix made more likely to occur, since full-paragraph selections now get genuinely longer, more literal translations instead of a short padded guess). The parsing fix is the one guaranteed to work regardless of model compliance — the added prompt instruction is a cheap improvement but not load-bearing on its own, consistent with the project's existing stance (see the prior Define entries) that prompt instructions alone are not a reliable enforcement mechanism. For the popup, "scroll the page to reveal it" — the user's first framing of the symptom — can't work for a `position: fixed` element regardless of which container scrolls; repositioning the element itself is the only correct fix given the app's no-document-scroll layout. `clampPopupTop()` is extracted as a pure function (rather than inlined DOM math in `app.js`) specifically so it's unit-testable without a real layout engine — jsdom's `getBoundingClientRect()` always returns zeros, so the actual clamping arithmetic has to live somewhere that can be tested with hand-supplied numbers.

---

## 2026-06-19 — Define scope-creep fix: prompt constraint + per-call temperature (Option B)
**Superseded in part by:** 2026-10-15 — OpenAI Define drops temperature when the model rejects it; partly supersedes 2026-06-19

**Decision:** Two changes, both scoped to the Define lookup path only. (1) `buildDefinePrompt()`'s system instruction (`js/prompt.js`) now states explicitly that `context` exists solely to disambiguate sense and is not text to translate, and that `TRANSLATION` must cover only the exact quoted span — never adding, inferring, or borrowing words from `context`, even when the quoted text reads as an incomplete fragment on its own. (2) `generateContent()` and its three provider functions (`callClaude`/`callOpenAI`/`callGoogle`) in `js/llm.js` gained an optional `temperature` parameter, spread into the request body only when defined (`...(temperature !== undefined && { temperature })`; Google nests it under `generationConfig`). The Define call site in `js/app.js` passes a new `DEFINE_TEMPERATURE = 0` constant; the story-generation call site passes no temperature argument, so it keeps each provider's existing default unchanged.  
**Rationale:** Investigation (see `docs/PLAN.md` "Define translation scope-creep") found two independent mechanisms behind inconsistent, padded Define translations for short selections like "pasado algunos": the system prompt never told the model that `context` was sense-disambiguation only, so the model filled in words from context to make the fragment read as a complete clause; and `generateContent()` had no determinism control, so repeated identical requests sampled differently each time. The two fixes are independent and were implemented together (Option B, chosen over prompt-only Option A) because the prompt fix alone does not make repeated lookups of the same selection consistent — variance was an explicit part of the reported symptom, not just the padding itself. Temperature stays opt-in via an optional parameter (default `undefined`, i.e. no change to the request body) specifically so story generation, which wants sampling variety, is unaffected. Near-zero rather than provider-specific "deterministic" modes was chosen as the simplest cross-provider lever; the investigation notes that even temperature 0 does not guarantee bit-identical output on every provider, and that genuinely ambiguous fragment selections spanning a verb-phrase boundary still have no single universally "correct" translation — this fix controls padding and variance, it does not resolve linguistic ambiguity that depends on grammar outside the selection.

---

## 2026-06-16 — Settings popover converted to modal dialog (v5.2.5)
**Decision:** The Settings popover (`.display-popover-wrap` / `#display-popover`, an absolutely-positioned dropdown) is replaced with `#display-settings-modal`, a `<dialog>` opened via `showModal()` — the same interaction pattern as File and History. The backdrop is overridden to a flat 50% black tint with no blur: Pico sets `backdrop-filter` (and `-webkit-backdrop-filter`) via the `--pico-modal-overlay-backdrop-filter` custom property, so all three (the property, and both prefixed/unprefixed properties on `::backdrop`) had to be overridden to fully kill the blur. The dialog's `<article>` is constrained to `max-width: 340px` — narrower than File (540px) and History (560px) — sized to its actual content rather than inheriting Pico's 700px default, which only applies if no width is set on the article (setting `max-width` on the `<dialog>` element itself has no effect, since Pico forces `dialog { min-width: 100% }`). The header uses the same `display:flex; justify-content:space-between` rule as the other two modals so the Close button sits upper-right instead of stacking below the title. The checkbox label is also updated from "Define mode" to "Define highlighted text" for clarity.  
**Rationale:** Settings was the only toolbar button using a different interaction pattern (inline dropdown vs. centered modal) than File and History, which read as inconsistent. A modal with a near-transparent backdrop keeps the live-preview benefit (you can see theme/font-size changes take effect against the reading panel) while unifying the interaction model across all three toolbar buttons.

---

## 2026-06-15 — Fullscreen button reverted to toolbar; Settings font-size fix (v5.2.4)
**Decision:** The `⤢` fullscreen toggle is moved back into `#reading-toolbar`, right-aligned using `margin-left: auto`. The `position: absolute` overlay approach from v5.2.3 is abandoned. The `#display-settings-btn` selector is added explicitly to the `#reading-toolbar > button` font-size rule (the `>` direct-child selector previously excluded it because the button is nested inside `.display-popover-wrap`). `position: relative` is removed from `#reading-panel`.  
**Rationale:** The overlay at 30% opacity was effectively invisible — user could not locate the button during review. The toolbar placement is unambiguous. The Settings button was rendering at Pico's default font size (too large relative to File and History) due to the CSS selector gap; the explicit addition fixes the visual inconsistency.

---

## 2026-06-15 — File modal added; toolbar reduced to ⚙ / File / History (v5.2.3)
**Decision:** Load Text, Export .md, and Export .html are consolidated into a single **File** modal triggered by a `File` toolbar button. The modal has two sections separated by a rule: **Open** (the existing load-text form — title input, textarea, load-from-file, Display button) and **Save as** (Export .md and Export .html, disabled until a piece is loaded, replacing the previous hidden-until-loaded pattern). The `load-text-modal` dialog is removed; all its content moves into `file-modal` with IDs preserved. The fullscreen toggle (⤢) leaves the toolbar entirely and is repositioned as a `position: absolute` overlay in the top-right corner of `#reading-panel` (`position: relative` added), styled at 30% opacity with full opacity on hover — visible but unobtrusive. The reading toolbar is now three items: ⚙ · File · History. Dead CSS (`#define-btn[aria-pressed]`, `#font-size-select`) is removed.  
**Rationale:** Load Text and Export are two directions of the same file operation — they belong together. Moving the fullscreen button out of the toolbar removes a navigation control from a row meant for content tools, and the overlay pattern keeps it accessible without consuming toolbar space. Export buttons change from `hidden` to `disabled` because they now live inside a modal the user explicitly opens — hiding them there would make the Save as section appear broken.

---

## 2026-06-15 — Font size and Define moved into ⚙ Display popover (v5.2.2)
**Decision:** The `S / M / L` font-size select and the **Define** toggle button are removed from the reading toolbar. Font size moves into the ⚙ Display popover as a full-label select (Small / Medium / Large). Define mode moves into the same popover as a checkbox below a `<hr>` separator. The popover now owns all "how I'm reading right now" controls: theme, column width, font size, and define mode. The font-size class logic is extracted into `applyFontSizeClass()` in `display.js` for testability; `applyFontSize()` in `app.js` calls it and handles storage. `FONT_SIZES` constant removed (no longer needed). `.settings-fontsize-row` CSS added, sharing styles with the existing `.settings-theme-row`.  
**Rationale:** The toolbar had no organizing principle. Font size and Define are display/reading-mode preferences — they belong alongside the other display settings, not inline in the toolbar. Removing them reduces the toolbar from ~8 items to ~5, with Phase 3 planned to reduce it further to 3.

---

## 2026-06-15 — Select All / Copy buttons removed; scoped Ctrl-A added (v5.2.1)
**Decision:** The **Select All** and **Copy** toolbar buttons are removed. `#content-display` gains `tabindex="0"` so it receives focus on click. A document-level `keydown` handler intercepts Ctrl-A / Cmd-A and, when `#content-display` is the active element, calls `selectContentDisplay()` (extracted into `display.js`) instead of the default browser select-all. Ctrl-C works natively once the selection is scoped. The selection logic is exported and unit-tested in `display.test.js`.  
**Rationale:** The buttons existed solely to work around the browser's default Ctrl-A selecting the entire page rather than just the story. A scoped keyboard shortcut is the correct fix — it removes two buttons from an already-crowded toolbar without losing any capability. The shortcut activates only after the user clicks into the reading area, which is the natural context in which they would want to select story text.

---

## 2026-06-15 — HTML export added; Export .md button renamed (v5.2.0)
**Superseded in part by:** 2026-12-14 — One shared markdown renderer for the reader and the HTML export

**Decision:** A second per-piece export button, **Export .html**, is added to the reading toolbar alongside the existing Markdown export (renamed from "Export ↓" to "Export .md" for clarity). The HTML file is self-contained: embedded CSS (Georgia serif, 70ch max-width, 1.7 line-height), a metadata bar (CEFR, dialect, word count, topic, date), and the story body rendered as HTML paragraphs. The markdown-to-HTML rendering helpers (`escapeHtml`, `inlineMarkdown`, `renderBlock`, `parseTitleBody`) are implemented directly in `export.js` rather than imported from `display.js`, keeping the modules independent. The `lang="es"` attribute is set on the exported document.  
**Rationale:** Markdown is useful for developers and Obsidian users, but sharing a story via email, iMessage, or a mobile reading app requires HTML or a format browsers can display natively. A self-contained `.html` file opens correctly on any device without a Markdown renderer. epub/PDF were considered and deferred — epub requires a zip-of-XML format with no browser-native API, and browser-generated PDF output is OS-dependent; HTML covers the mobile-sharing use case with zero extra dependencies.

---

## 2026-06-08 — Remove i+1 vocabulary hint system and mastery tracking (v5.1.0)
**Decision:** The entire i+1 vocabulary hint feature is removed: the `vocabHintsEnabled` profile setting, all hint configuration UI (`vocab-hint-*` elements), `getForPrompt()`, and the mastery tracking subsystem (`seenCount`, `recordSeen`, `deriveMastery`, the M0–M5 badge display, and `vocab-mastery-breakdown`). The `autosave` setting is retained and moved directly onto the Vocab tab. The `inactive` field (skip/resume) is retained. The vocab store, Define lookups, Anki export, and the `lookupCount`/`lastSeen` fields all remain.  
**Rationale:** The hint system added cognitive overhead (six tuneable parameters) for an effect that is unreliable by design — the LLM treats the hint list as a soft suggestion, not a constraint. Real-world usage showed the vocabulary hint block rarely influenced generated content noticeably, while the configuration UI created ongoing maintenance surface and confused new users. Mastery badges were only meaningful in the context of the hint system (thresholds, re-expose logic); without it they became orphaned metadata with no actionable use. A clean vocabulary list with lookup tracking, skip/resume, and Anki export covers the genuine use cases without the complexity.

---

## 2026-06-08 — Rename srsEnabled → vocabHintsEnabled; retire SRS terminology (v5.0.0)
**Decision:** The `srsEnabled` profile settings key is renamed to `vocabHintsEnabled`. All associated identifiers are renamed: HTML element IDs (`srs-*` → `vocab-hint-*`), CSS classes (`.srs-grid`, `.srs-subfield`), JS functions (`renderSrsFields` → `renderVocabHintFields`, `saveSrsFields` → `saveVocabHintFields`), and local variables (`srsSettings` → `hintSettings`). SPEC.md §1.5 renamed from "SRS Parameters" to "Vocab Hint Parameters". This is a breaking schema change — existing profiles with `srsEnabled: true` lose that preference on next load; the setting resets to off (the default).  
**Rationale:** The remaining feature is not SRS. Spaced Repetition requires scheduling control — the system decides when the learner sees each item. What Krashen does is inject a soft vocabulary hint into the LLM prompt; the LLM is not guaranteed to follow it, and the user controls content generation timing, not the system. Calling it SRS was a misnomer that implied a capability the tool doesn't have. `vocabHintsEnabled` accurately describes what the toggle does.

---

## 2026-06-08 — Tooltip-first help text; inline hint paragraphs removed (v4.1.1–4.1.3)
**Decision:** All supplementary help text (inline `<p>`, `<small>`, and hint paragraphs beneath form fields) is removed and replaced with `title` attributes on the associated control. Labels mirror the same `title` so hovering anywhere on a label+control row shows the tooltip. The `#provider-hint` dynamic element and `updateProviderHint()` are deleted; the CORS warning for Claude is now baked permanently into the provider select's `title`. The word-cap pairing explanation, i+1 description, and API key storage notice follow the same pattern.  
**Rationale:** Inline hint text consumed vertical space in an already-compact sidebar. `title` tooltips are zero-height, universally understood, and appropriate for a power-user configuration panel used on desktop. The approach is consistent across all three tabs and all dynamic vocab row elements.

---

## 2026-06-08 — Settings tab eliminated; two-tab layout (Configure | Vocab); accordion sections; API keys merged into Provider (v4.1.0)
**Decision:** The Settings tab is removed entirely. Its contents are redistributed: API keys and model overrides move into the Provider accordion section of the Configure tab (now merged with the provider select already there); theme and column width move to a ⚙ popover button in the reading toolbar. The Generate tab is renamed Configure. All four form sections (Provider, Content, Learner Profile, Linguistic Focus) become collapsible `<details>` accordion elements — only one open at a time, Provider open by default. The `vocabEnabled` checkbox moves from Settings → Features to the top of the Vocab tab, where it gates a `#vocab-features` div containing two accordion sections (Vocabulary and i+1 Hints). The Vocab tab is now always visible. The prompt debug panel becomes a permanent `<details>` collapse at the bottom of Configure with no localStorage toggle.  
**Rationale:** The Settings tab had become a catch-all with no coherent theme — API credentials, display preferences, and a feature flag lived there for no reason other than "not fitting elsewhere." Distributing its contents to contextually correct locations (credentials with provider config, display with reading controls) removes a tab, reduces navigation, and makes each setting findable by context rather than by knowing where it was put. Accordion sections replace flat fieldsets to recover vertical space while keeping all parameters accessible. The two-tab layout (Configure | Vocab) is the simplest structure that accommodates all use cases, including the ALG-mode where Vocab is hidden.

---

## 2026-06-08 — Review and Study modals removed; i+1 injection made opt-in; Anki export added (v4.0.0)
**Decision:** The post-story Review modal (per-word mastery rating) and the Study modal (active-recall flashcard session) are removed. The i+1 vocabulary hint injection (`srsEnabled`) is now off by default for new profiles, renamed from "Enable i+1 vocabulary constraints" to "Nudge the LLM with vocabulary context" with a clarifying note that the LLM is not guaranteed to follow the hints. Anki TSV export is added to the Vocab tab. A prompt debug panel (off by default) is added to Settings, showing the exact system and user prompts from the last generation.  
**Rationale:** Full SRS requires control over what the learner sees next — but Krashen's core premise is user-driven content generation. These are fundamentally at odds: we can hint the LLM but not guarantee re-exposure timing. The Review and Study modals were bolted-on SRS that couldn't deliver real spaced repetition and added UI complexity without proportionate benefit. Removing them sharpens the tool's identity: Krashen is a reading and vocabulary-collection tool; the learner handles review with Anki or whatever method they prefer. The rename of the i+1 toggle sets honest expectations. The prompt debug panel addresses a recurring question about which UI fields affect which LLM parameters.  
**Version:** 4.0.0 — removing shipped features is a breaking change by semver convention.

---

## 2026-06-05 — Vocab store normalised to lemma keys; surface forms tracked in entry.forms[]
**Decision:** `recordLookup` signature changes to `(lemma, surfaceForm, translation, context)`. The store key is the lemma (base/dictionary form, lowercase). Each entry gains a `forms: string[]` field recording every surface form encountered via Define. The Define prompt is updated to request `LEMMA: ...\nTRANSLATION: ...` format so the LLM provides the base form alongside the translation. `recordSeen` builds a reverse form→lemma index at runtime to credit seen counts when known inflected forms appear in generated stories. Unknown inflections are silently skipped (no per-word LLM call). Existing surface-form entries remain valid and are not migrated.  
**Rationale:** Spanish conjugations and plurals (hablo/hablas/hablé → hablar; gato/gatos → gato) produce duplicate vocab entries under the old key-by-surface-form scheme. Deduplication to a single lemma entry with a `forms` list gives accurate mastery tracking, a cleaner vocab list, and a record of which inflections the learner has encountered. LLM-supplied lemma is the cheapest normalization approach — no library, no extra API call, LLM already knows the base form. Accent handling is not needed: the Define workflow always uses LLM-generated (correctly accented) text; manual search does not yet exist.

---

## 2026-06-05 — Vocabulary features are opt-in, off by default for new profiles
**Decision:** A per-profile boolean `settings.vocabEnabled` (default `false`) gates the entire vocabulary subsystem. When `false`: the Vocab tab, Review/Study toolbar buttons, and "Save to vocab" in the Define popup are all hidden. Define remains available for occasional lookups. Existing profiles without the key default to `true` (backwards compat). Toggle lives in Settings → Features.  
**Rationale:** The ALG (Automatic Language Growth) community, including Dreaming Spanish, discourages explicit vocabulary study, flashcards, and word lists as counterproductive to acquisition. Exposing these features by default would generate controversy when presenting the tool to those communities. Hiding them by default makes Krashen safe to demo as a pure reading tool while keeping the full vocabulary workflow accessible to users who want it.

---

## 2026-06-05 — Tab layout consolidated from 4 tabs to 3; Tuning merged into Vocab; order fixed as Generate | Settings | Vocab
**Decision:** The four-tab layout (Generate / Vocab / Tuning / Settings) is replaced by three tabs: Generate, Settings, and Vocab. SRS / i+1 parameters move into the lower section of the Vocab tab. Tab order is fixed: Generate and Settings always appear together; Vocab appends to the right only when `vocabEnabled` is true. A small "Profile" label is added above the profile chip.  
**Rationale:** Tuning was a thin tab whose sole content (SRS parameters) is directly related to vocabulary tracking. Splitting them forced users to context-switch between two tabs to manage related concerns. Merging them into one Vocab tab gives each concern a permanent home without increasing cognitive overhead. Placing Generate and Settings adjacent — rather than separating them with hidden tabs — ensures the two always-visible tabs cluster naturally regardless of vocab state. The Profile label disambiguates the chip for first-time users who might not immediately recognise the name+words row as a profile selector.

---

## 2026-06-04 — userMastery field overrides algorithmic mastery derivation
**Decision:** Vocab entries gain an optional `userMastery` field (0–5). When set, it takes precedence over the algorithmically derived `mastery` field in `getForPrompt()` and all UI display. The algorithmic derivation (`deriveMastery` from `seenCount`/`lookupCount`) continues to run on `recordSeen` and `recordLookup` but only writes to `mastery`, never to `userMastery`. `userMastery` is only written by explicit user rating and persists until the user re-rates.  
**Rationale:** Passive tracking (seen/lookup counts) cannot reflect the user's actual knowledge — a word encountered once might be instantly known, or still unfamiliar after ten exposures. The user's explicit rating is the ground truth. Keeping both fields allows the algorithmic system to keep accumulating signal underneath, which means a future change to the mastery algorithm can re-derive from counts without discarding the user's rating history.

---

## 2026-06-04 — Post-story vocab review modal (Anki-style ratings)
**Decision:** After generating or loading a story, a "Review" button appears in the reading toolbar. It opens a modal listing every tracked vocab word that appeared in the story, sorted by effective mastery (lowest first). Each row shows term, translation (if recorded), mastery badge, and four rating buttons: Again (−1), Hard (±0), Good (+1), Easy (+2). Ratings write to `entry.userMastery`. The modal closes via Done or backdrop click. `refreshVocab` is called after each rating so the Vocab tab stays in sync.  
**Rationale:** The passive SRS loop (generate → read → track) needed an active feedback mechanism to close the loop, as in Anki. Post-story is the natural moment for review: the user has just read the words in context and can rate recall accurately. All-at-once list is preferred over one-at-a-time flashcard mode because the content is a story (user already saw the words) rather than a blind test.

---

## 2026-06-01 — CEFR level auto-pairs with word-frequency cap
**Decision:** Changing the CEFR level in the Generate tab automatically updates the vocabulary cap to its natural pairing (A0/A1→550, A2→1,000, B1→2,000, B2→3,000, C1→5,000, C2→7,500/unrestricted). The user can override the cap independently after selecting a level. A hint below the selector explains the pairing and when to deviate.  
**Rationale:** CEFR level and vocabulary cap are related but not identical axes — CEFR governs grammar and discourse complexity, the cap controls vocabulary breadth. Keeping both gives power users meaningful control: a lower cap with a higher CEFR level challenges grammar while keeping vocabulary familiar; a higher cap with a lower CEFR level exposes broader vocabulary at a comfortable grammar level. But leaving them independent with no coupling caused user confusion (selecting C2 while keeping top-1,000 words actively contradicts the intent). Smart defaults eliminate the most common misconfiguration while preserving the override.  
**Non-default combinations:**  
- *Higher CEFR + lower cap* (e.g. B2 grammar + top 1,000 words): grammatically complex with restricted vocabulary. Unusual; may suit learners whose grammar outpaces their reading exposure.  
- *Lower CEFR + higher cap* (e.g. A2 grammar + top 3,000 words): familiar grammar with broader vocabulary exposure. Good for building reading vocabulary without increasing structural difficulty.

---

## 2026-06-01 — Topic-aware re-expose: won't build automated version
**Decision:** No automated topic-tagging or domain-matching for the re-expose list. The per-word Skip/Resume controls (v3.3.0) are the intended workflow for topic management: suppress irrelevant words before generating, resume them when appropriate.  
**Rationale:** Automated topic-awareness would require a tagging UI, a schema change to the vocab store, and some mechanism to match the current topic field against entry tags (manual or LLM-assisted). That's significant scope without real usage data to validate the design. Skip/Resume is genuinely usable and avoids over-engineering a problem that may not manifest in practice.

---

## 2026-05-31 — Profile import/export bundle schema and placement
**Decision:** Export bundle schema `krashen-profile-v1` contains: `schema`, `exportedAt`, `profile` (name, created, lastActive, wordsRead, settings, formDefaults — no id), and `vocab` (full store object). Profile id is excluded and regenerated on import. History is excluded — the existing library export covers that separately. Export/Import controls live in the profile chip panel (Export button active when a profile is selected; Import always available). Name collisions on import are resolved automatically by appending a numeric suffix. Imported profiles are not auto-activated.  
**Rationale:** Omitting the id prevents collisions; omitting history keeps the bundle focused on the learner configuration and vocabulary, not the content archive. The chip panel is the correct home since profile management already lives there.

---

## 2026-05-31 — Per-word vocab controls: delete and skip/resume
**Decision:** Each vocab entry in the Vocab tab gets a **Skip** button (hides from i+1 prompt constraints without deleting) and a **×** delete button (permanent removal, no confirm). Inactive entries are hidden from the list by default; a "Show hidden (N)" toggle reveals them with a Resume button. Individual deletes require no confirm — the word can be re-saved via Define. Only bulk "Clear vocab" keeps its confirm.  
**Rationale:** Delete handles cleanup (typos, unwanted saves). Skip/resume handles topic management: words from unrelated domains can be suppressed without losing mastery data. This is the manual workaround for topic-aware re-expose until that is designed. Hiding inactive by default keeps the list uncluttered; the toggle makes re-enabling discoverable without being prominent.

---

## 2026-05-31 — Per-profile vs. global settings boundary formalised
**Decision:** API keys, model overrides, and display preferences (theme, font size, column width) are **global** (`krashen_settings`). SRS parameters, autosave, vocab store, and **form defaults** are **per-profile**. Form defaults cover the six Learner Profile + Provider fields: `provider`, `cefrLevel`, `wordCap`, `targetLanguage`, `targetDialect`, `nativeLanguage`. Content and Linguistic Focus fields (topic, format, length, tense focus, etc.) are not persisted — they are ephemeral per-session choices. History remains global with per-entry profile stamps; filtering UI is deferred.  
**Rationale:** API keys and display preferences follow the device, not the learner. Provider selection travels with the profile because different profiles may prefer different providers. The Learner Profile fieldset fields define who the learner is and belong on the profile object. Topic and other content fields vary every session by design and carry no signal worth persisting.

---

## 2026-05-31 — History entries stamped with active profile at generation time
**Decision:** Each history entry now includes `profileId` and `profileName` from the active profile at generation time (both `null` when no profile is active). The profile name is displayed in the History modal detail line. Existing entries without these fields continue to work — the fields are simply absent.  
**Rationale:** Establishes the data foundation for per-profile history filtering without requiring a schema migration or scoping decision now. The stamp is additive and backward-compatible. Full history scoping (filtering modal by profile, or per-profile storage) is deferred until the history UI gets its own redesign pass.

---

## 2026-05-31 — Tabbed left panel replaces Settings modal (v3.1 UI re-org)
**Decision:** The Settings modal is eliminated. The left panel becomes a four-tab layout (Generate / Vocab / Tuning / Settings). A persistent profile chip above the tabs always shows the active profile name and cumulative words-read counter; clicking it expands profile management.  
**Rationale:** The modal had become a dumping ground mixing API credentials, SRS parameters, vocab data, and display preferences. Tabs give each concern a permanent, labelled home. The profile chip solves the "which profile is active" problem without opening anything. Architecture selected after evaluating three candidate layouts (tabbed sidebar, icon rail, reading-first drawer); tabbed sidebar won on familiarity and minimal workflow disruption.

---

## 2026-05-31 — Save-on-change replaces the Save button
**Decision:** All settings fields (API keys, model names, SRS params, theme, column width) now save immediately on blur or change. The explicit Save button is removed.  
**Rationale:** All storage is localStorage — there is no network call, no failure mode, and no meaningful escape hatch. The Save button provided only the illusion of a two-phase commit. Theme already saved on change before this refactor; extending the same pattern to all fields is consistent and removes an unnecessary interaction step.

---

## 2026-05-31 — wordsRead stored on the profile object
**Decision:** `profile.wordsRead` is a cumulative integer on the profile object itself, incremented by `incrementWordsRead()` after each successful generation.  
**Rationale:** History entries are global (not per-profile), so accumulating from history at read time would require filtering by profile — which doesn't exist yet. Storing directly on the profile is simpler, backward-compatible (missing field defaults to 0), and doesn't depend on history scoping being resolved.

---

## 2026-05-31 — words-read is pure exposure; no level-to-words mapping
**Decision:** The words-read counter shows a raw cumulative total. No thresholds, no level labels, no "you're at B1" inference.  
**Rationale:** Level-to-words mappings are associated with commercial CI platforms (Dreaming Spanish etc.) and their specific content types. Reproducing them would create IP risk and false precision. The user interprets their own progress.

---

## 2026-05-30 — Storage adapter pattern for profiles.js and vocab.js
**Decision:** Both modules are written as factory functions that accept a storage adapter (`{getItem, setItem, removeItem}`) rather than directly calling `localStorage`. The browser auto-initialises with `localStorage`; tests pass an in-memory mock.  
**Rationale:** Testability in Node (no DOM, no localStorage). Also makes future export/import of profile data straightforward — swap the adapter without touching module logic.

---

## 2026-05-30 — profiles.js and vocab.js as ES modules with a browser side-effect
**Decision:** Both files use `export default` (proper ESM). They set `window.KrashenProfiles` / `window.KrashenVocab` as a module-load side effect, guarded by `typeof window !== 'undefined'`. Loaded in the browser as `<script type="module">`.  
**Rationale:** The project root has `"type": "module"`, so Node 22 treats all .js files as ESM. UMD-style IIFE wrappers fail because `typeof module` is undefined in ESM context. Pure ES modules loaded as `<script type="module">` work cleanly in the browser and are importable via Node 22's `require(esm)` compatibility layer in tests (accessed as `.default`).

---

## 2026-05-30 — CJS test runner co-existing with Vitest
**Decision:** `tests/package.json` sets `"type": "commonjs"` so the Node test runner and its test files can use `require()`. `vitest.config.js` excludes `profiles.test.js` and `vocab.test.js` so Vitest doesn't try to run them.  
**Rationale:** The new modules are not testable under Vitest without a full jsdom setup. A minimal Node-only runner with no npm deps is faster and sufficient for pure-logic modules.

---

## 2026-05-30 — Autosave vs. popup-save in Define flow
**Decision:** The Define popup shows a "Save to vocab" button by default. If the active profile has `settings.autosave === true`, the entry is saved immediately after the translation arrives and a toast confirms it.  
**Rationale:** Most lookups are exploratory (hover-and-check), not all of them are worth saving. Making save opt-in per lookup reduces noise in the vocab store. Users who prefer automatic tracking can enable autosave per profile.

---

## 2026-05-30 — Word extraction for recordSeen()
**Decision:** Words are extracted from generated content by lowercasing the full text, replacing Spanish punctuation characters (`¡!¿?.,;:«»"'()-—`) with spaces, splitting on whitespace, filtering empty strings, and deduplicating with a Set.  
**Rationale:** Simple and sufficient for Spanish. Avoids treating punctuation-attached tokens (e.g. "hola,") as separate from their base form. No stemming or lemmatisation — the vocab store uses exact lowercase terms to match what the user sees and looks up.

---

## 2026-05-30 — SRS algorithm is toggleable per profile
**Decision:** Each profile has a `settings.srsEnabled` boolean (default `true`). When false, `handleGenerate()` passes `null` for `vocabContext`, so no i+1 block is injected into the prompt. Vocab tracking (recordSeen, recordLookup) still functions regardless.  
**Rationale:** Some users may want vocabulary tracking for their own reference without constraining the LLM prompt. Separating "track vocab" from "use vocab in prompts" gives finer control without adding a second tracking toggle.

---

## 2026-05-30 — Mastery level 3 upper bound dropped
**Decision:** The mastery derivation uses `lookupCount >= 2` for level 3 rather than the spec's `lookupCount >= 2 && lookupCount <= 3`.  
**Rationale:** The edge case where `lookupCount > 3` and `seenCount <= lookupCount` would fall through to level 0 with a strict upper bound, which is wrong (heavily studied words should not appear untracked). Level 3 ("still reinforcing") is the correct floor for any heavily-looked-up word that hasn't been re-encountered naturally.

---

## 2026-05-28 — TTS removed from roadmap entirely
**Decision:** TTS has been removed from the v2 scope and from the long-term roadmap. The scaffolded `tts.js` stub and related SPEC entries remain in place but are inactive.  
**Rationale:** AI-generated TTS is a poor substitute for native-speaker comprehensible-input audio (Dreaming Spanish, Pimsleur, etc. do this better). Implementation complexity is high, provider fragmentation is a maintenance burden, and the core value of Krashen is in graded *reading* material. Adding TTS would widen scope without deepening the niche.

---

## 2026-05-28 — Generated content opens with a ## title line
**Decision:** The LLM is instructed to begin every response with a title in the format `## Title Here`. `display.js` extracts this line, renders it as `<h1 class="content-title">`, and the rest of the content is rendered as body paragraphs. The title is also stored on the history entry.  
**Rationale:** Untitled content is hard to navigate in the History modal. A structured prefix is more reliable than asking the LLM to embed a title somewhere in the prose.

---

## 2026-05-28 — Column width is user-configurable, not hardcoded
**Decision:** `--content-max-width` is a CSS custom property set at runtime from `settings.ui.maxWidth` / `settings.ui.maxWidthValue`. Default is 70 ch, but the user can change or disable it in Settings.  
**Rationale:** The right comfortable reading width varies by screen size, font, and user preference. A hardcoded `70ch` was correct for one user's monitor and wrong for others.

---

## 2026-05-28 — gemini-2.0-flash briefly adopted then reverted to gemini-2.5-flash
**Decision:** During v2, the default Google model was temporarily changed to `gemini-2.0-flash` (v2.0.4) and then reverted to `gemini-2.5-flash` (v2.0.5).  
**Rationale:** Free-tier quota for `gemini-2.0-flash` is zero in some regions/accounts, producing an immediate hard error. `gemini-2.5-flash` has confirmed free-tier quota available and is kept as the default. If a user hits demand throttling on `gemini-2.5-flash`, `gemini-2.0-flash` remains a viable fallback in Settings.

---

## 2026-05-27 — Google model updated from gemini-2.0-flash to gemini-2.5-flash
**Decision:** Bumped `GOOGLE_MODEL` to `gemini-2.5-flash` in v1.0.5.  
**Rationale:** `gemini-2.0-flash` became unavailable to new users. `gemini-2.5-flash` is Google's current recommended model.

---

## 2026-05-27 — Google model updated from gemini-1.5-pro to gemini-2.0-flash
**Decision:** Bumped `GOOGLE_MODEL` to `gemini-2.0-flash` in v1.0.2.  
**Rationale:** `gemini-1.5-pro` was deprecated and removed from the v1beta API, causing a model-not-found error at runtime. `gemini-2.0-flash` is the current stable replacement.

---

## 2026-05-26 — storage.js defaults are deep-copied on every read
**Decision:** `getSettings()` reconstructs a fresh object via recursive `deepMerge` rather than spreading `DEFAULT_SETTINGS`. No caller ever receives a reference into the module-level default.  
**Rationale:** A shallow spread caused `setApiKey()` to mutate `DEFAULT_SETTINGS.apiKeys` directly, so stored values persisted across test runs even after `localStorage.clear()`. Deep-copying on read eliminates the shared-reference hazard. Any future change to `getSettings()` must preserve this invariant or the bug silently returns.

---

## 2026-05-26 — LLM model constants pinned in llm.js; expected to be updated each version
**Superseded by:** 2026-12-14 — Default provider models centralized in DEFAULT_MODELS

**Decision:** `llm.js` hardcodes `claude-opus-4-5`, `gpt-4o`, and `gemini-2.0-flash` as module-level constants.  
**Rationale:** Pinning prevents silent drift to unknown model behaviour on provider-side changes. The constants are intentionally visible at the top of the file so they are easy to update. Review and bump these with each meaningful version of Krashen, or when a provider deprecates the pinned model.

---

## 2026-05-26 — Three LLM providers: Claude (primary), OpenAI (secondary), Google Gemini (tertiary)
**Decision:** Support Claude, OpenAI, and Google Gemini as user-selectable LLM providers. Claude is the default. All three are abstracted behind the same `generateContent()` interface in `llm.js`.  
**Rationale:** Existing userbase already expects Google Gemini support. Abstracting providers behind a single interface means adding a fourth provider later requires only a new internal handler, not changes to callers.

---

## 2026-05-26 — Browser-only, no backend
**Decision:** Static site only, deployable to GitHub Pages. No server-side component.  
**Rationale:** Keeps hosting free and simple. User-supplied API keys mean no auth layer needed. Aligns with prior projects (apg-web, HablaBot).

---

## 2026-05-26 — User-supplied API key, localStorage only
**Decision:** API keys entered by user, stored in localStorage, never sent anywhere except the chosen LLM/TTS provider.  
**Rationale:** Enables public deployment without exposing a shared API key. Consistent with HablaBot security model.

---

## 2026-05-26 — Claude API primary LLM, OpenAI secondary
**Decision:** Default to Claude for content generation; support OpenAI as switchable alternative.  
**Rationale:** Claude produces high-quality graded content. OpenAI familiarity provides fallback. Provider should be abstracted so switching doesn't require deep changes.

---

## 2026-05-26 — TTS scaffolded but not implemented in v1
**Decision:** TTS parameters included in prompt template data model and UI placeholders added, but playback not implemented until v2.  
**Rationale:** Avoids blocking v1 on TTS integration complexity while ensuring the architecture doesn't need to be retrofitted later.

---

## 2026-05-26 — Vocabulary tracking deferred, data model defined early
**Decision:** No vocabulary tracking UI in v1, but the data model (seen-words list, session metadata) defined before v1 ships.  
**Rationale:** i+1 prompt constraint, Anki export, and progress tracking are all high-value features. Defining the data model early prevents localStorage schema conflicts later.

---

## 2026-05-26 — Click-to-translate deferred, content must remain selectable
**Decision:** Click-to-translate not implemented in v1. Content text must remain DOM-selectable (no canvas rendering, no disabling of selection).  
**Rationale:** Retrofitting click-to-translate onto non-selectable text would require a rewrite of the display layer.

---

## 2026-05-26 — CEFR level paired with common-word cap for difficulty
**Decision:** Difficulty is expressed as both a CEFR label AND a common-word-count cap (e.g. A2 + top 1000 words). Both are passed to the LLM prompt.  
**Rationale:** CEFR level alone produces inconsistent output. Pairing with a word frequency constraint significantly improves calibration of generated content.

---

## 2026-05-26 — Vanilla JS for v1, framework door left open
**Decision:** No JS framework in v1. Plain HTML/CSS/JS.  
**Rationale:** Keeps the project lightweight and dependency-free. If complexity grows (state management, component reuse), a lightweight framework (e.g. Alpine.js or Preact) can be introduced without a full rewrite if the JS is kept modular.
