# Krashen — Feature Spec

_Living document. Update as decisions are made. See DECISIONS.md for rationale on key choices._

---

## 1. Content Configuration (The Prompt Template)

The core of Krashen is a structured prompt template that a user fills out to specify the content they want. The tool assembles these parameters into an LLM system prompt + user prompt.

### 1.1 Learner Profile Parameters

| Parameter | Options / Format | Notes |
|---|---|---|
| CEFR level | A0, A1, A2, B1, B2, C1, C2 | Primary difficulty control; A0 is a Krashen extension for absolute beginners below A1 |
| Common word cap | 550 / 1000 / 2000 / 3000 / 5000 / 7500 | "Stick to the N most common Spanish words" |
| Target dialect | Mexican, Rioplatense, Castilian, Central American, Neutral | Affects vocabulary, voseo/tuteo, regional expressions |
| Native language | Text field (default: English) | Used to flag false cognates and interference patterns |
| Known strong areas | Text field (optional) | e.g. "food vocabulary already solid — don't over-scaffold" |

### 1.2 Linguistic Targeting Parameters

| Parameter | Options / Format | Notes |
|---|---|---|
| Tense/grammar focus | Checklist of tenses + free text | e.g. "include pretérito, imperfecto; avoid subjunctive" |
| Sentence length ceiling | Number (words) | e.g. max 15 words per sentence |
| Dialogue vs. prose ratio | Slider or select: all-prose / mostly-prose / mixed / mostly-dialogue / all-dialogue | Dialogue tends to be more accessible for CI |
| Connector density | Low / Normal / High | High: explicitly request pero, así que, sin embargo, etc. |
| Specific words/phrases to include | Text field (comma-separated) | LLM instructed to weave these in naturally |
| Specific words/phrases to exclude | Text field (comma-separated) | |

### 1.3 Content Parameters

| Parameter | Options / Format | Notes |
|---|---|---|
| Fiction / nonfiction | Select | |
| General area | Science/math, Technology, History, Culture, Arts/Music, Nature, Daily life, Other | |
| Topic | Free text | e.g. "a night-shift nurse finds that a patient's chart has been changed" |
| Output length | Free-text number field (default 700); plain digits only, 50–3000 | Anything else (`1,500`, `12abc`, blank, out of range) is rejected by `validateConfig()` with an error message rather than silently replaced |
| Narrative person | 1st / 2nd / 3rd | 2nd person (tú) can feel more immersive |
| Output format | Single story, Dialogue only, Q&A, Crosstalk script | See format descriptions below |

#### Output format descriptions

| Format | Description |
|---|---|
| **Single story** | Continuous prose narrative (default). Third or first person. Best for reading flow and immersion. |
| **Article** | Informational prose, not a story. A plain, friendly explanation that opens with something concrete and makes one point per paragraph; no invented facts. Best for nonfiction topics ("All about big cats", "How volcanoes work"). Narrative person is not applied. |
| **Dialogue only** | A conversation between two or more characters, no narrative prose. Good for learning natural speech patterns and turn-taking. |
| **Q&A** | Question-and-answer pairs, like an interview or FAQ. Useful for practicing interrogative structures and short-answer comprehension. |
| **Crosstalk script** | A labelled two-speaker script (Speaker A / Speaker B), formatted like a play or screenplay. Designed to be read aloud by two people together. If the topic has two people, they are the speakers. |

Each format's description is sent to the model as a format note (`FORMAT_NOTES`, `js/prompt.js`). Narrative person is sent only for Single story, the only format with a narrator. Single story, Dialogue only and Crosstalk script also get a story note: characters whose wants conflict, closeness to one character, key moments in dialogue, and an ending that follows from events with no stated moral. At A0–A2 it also asks for feelings to be named plainly.

### 1.4 TTS-Specific Parameters _(removed from roadmap — see DECISIONS.md)_

TTS was scaffolded in v1 and planned for v2 but has been dropped. AI-generated speech
is a poor substitute for native-speaker CI audio, and the implementation complexity is
not justified by the value added. The parameters below are retained here for reference
only; they are not exposed in the UI and will not be implemented.

| Parameter | Options / Format | Notes |
|---|---|---|
| Voice | Nova / Shimmer / Onyx/ etc.| Choice is TTS-engine-specific |
| Desired pace | Slow / Natural / Fast | Passed to TTS provider; also affects prompt (slow = shorter sentences) |
| Pause marking | On/Off | When on, prompt instructs LLM to use punctuation to mark natural pauses |
| Avoid TTS-tricky words | On/Off | Prompt instructs LLM to avoid words TTS engines commonly mispronounce |

### 1.5 Vocab Parameters

| Parameter | Options / Format | Notes |
|---|---|---|
| Autosave lookups | Toggle (per profile) | When on, Define lookups are saved automatically; when off, a "Save to vocab" button appears |

---

## 2. Prompt Assembly

The app assembles configured parameters into a structured LLM prompt. This is the most important logic in v1.

- System prompt: establishes the LLM's role as a graded content generator, sets hard constraints (CEFR level, word cap, sentence length, grammar focus, dialect), and asks for dialogue in the dialogue punctuation of printed target-language fiction, one speaker turn per paragraph, never a leading hyphen (Crosstalk script and Q&A instead keep their speaker labels, still with no leading hyphen). The optional sentence-length ceiling is grouped under `## Language and Level` with the CEFR and word-cap constraints.
- The system prompt also states that the reader is an adult and that CEFR level limits the language, never the subject; to keep what the topic specifies; to use a few concrete details; and to output only the piece. The level descriptions therefore name no subject matter.
- Dialect: grammar (voseo, vosotros) and everyday regional vocabulary apply throughout. Slang belongs in informal dialogue, two or three expressions per piece. At A0–A2, and in articles at any level, narration is kept free of slang and idioms.
- User prompt: the content request (topic, format and its note, length, specific includes/excludes). The length is a firm target to be reached with substance, not recaps or repetition.

### Prompt design notes
- CEFR level alone is fuzzy; pairing it with a common-word cap produces significantly more calibrated output
- Grammar focus should be explicit: "use X tense; avoid Y tense" outperforms vague level labels
- Connector density instruction improves readability and naturalness for CI purposes

---

## 3. Content Display

- Generated content renders in a clean reading view
- Font, line height, and contrast optimized for comfortable extended reading
- Content is selectable; `#content-display` carries `tabindex="0"` so clicking into the reading area focuses it. Ctrl-A / Cmd-A while the reading area is focused selects only the story text (not the whole page). Ctrl-C then copies the selection natively.
- Paragraph structure preserved from LLM output
- Metadata shown: CEFR level, approximate word count, topic, date generated
- LLM response opens with a `## Title` line; rendered as a heading above the body
- **Content is stored and rendered as lightweight markdown, not plain text.** Beyond the mandated `## Title` line, nothing stops the LLM from producing `**bold**`, `*italic*`, headings, or bullet/numbered lists in the body, and `renderBlock()` (in `js/markdown.js`, shared by the reader in `js/display.js` and the HTML export in `js/export.js`) parses those constructs rather than treating them as literal characters. Body headings: `# ` and `## ` → `<h2>` (the title is the `<h1>`), `### ` → `<h3>`, `#### ` → `<h4>`; a `#` with no following space, or `#####` and deeper, stays literal text. A block of `- ` lines that looks like dialogue renders as one `<p>` per line with the hyphen kept, not as a `<ul>`. It looks like dialogue if it is a single line, if any line has a dialogue tag (a dash glued to a letter: ` —dijo`, ` –dijo`, ` -dijo`), or if any line opens with `¿` or `¡`. Other lists are unaffected. Any code that needs *plain* narratable text from `entry.content` — e.g. `js/apgWebExport.js` — must strip this markdown back out first; it cannot assume the stored string is already plain prose.
- Font size control: Small / Medium / Large applied to the reading panel
- Fullscreen mode: collapses the config panel to give full viewport to reading; Esc to restore
- Column width: user-configurable max-width (default 70 ch); can be disabled for full-width layout

### 3.1 Incomplete replies

`generateContent()` (`js/llm.js`) reports how each reply ended, normalized across providers:

| Status | Meaning | Generate | Define |
|---|---|---|---|
| `complete` | Normal stop, with text | Shown and saved | Shown and cached |
| `truncated` | Text, but stopped early (token limit, content filter, or any other abnormal reason) | Shown and saved with `truncated: true`; a notice appears above the piece, and History labels it "cut off" | Error; not cached |
| `empty` | No text | Error; nothing saved or counted toward words read. The message names hidden reasoning when that used up the token allowance | Error; not cached |

The output-token limit sent with each request is a writing share (`words × 2.2 + 300`, between 2048 and 8192) plus a fixed 4096 for hidden reasoning, which providers count against the same limit.

Nothing is retried automatically. Exports do not carry the cut-off notice; the library JSON export includes the `truncated` field.

---

## 4. Settings & Persistence

All settings save on change — there is no Save button.

### 4.1 Tab layout

Two tabs, both always visible: **Configure** and **Vocab**.

| Tab | Contents |
|---|---|
| Configure | Four collapsible accordion sections: Provider (+ API key/model), Content, Learner Profile, Linguistic Focus. Prompt debug `<details>` at bottom. |
| Vocab | `vocabEnabled` checkbox at top; when enabled: word list, Anki export, autosave toggle, Clear vocab. |

Accordion behavior: only one section can be open at a time within each tab. The first section opens by default.

### 4.2 Profile chip (always visible)

Above the tab bar: a small "Profile" label, then the active profile name + cumulative words-read counter. Click to expand for profile management (switch / create / delete / export / import).

### 4.3 Provider and API credentials (Configure → Provider section)

The Provider accordion section contains: provider selector (`#provider`), API key (`#api-key`), model override (`#api-model`), and a Test button. Changing the provider select loads the stored key and model for that provider. Keys and models are stored globally in `krashen_settings` (not per-profile) and saved on blur. Leaving the model override blank uses the provider default from `DEFAULT_MODELS` in `js/config.js`, which is the single source shared by generation fallbacks, storage defaults, and placeholder text.

### 4.4 Global display settings (Settings modal)

All reading-panel display controls live in a `<dialog>` modal triggered by the Settings button in the reading toolbar — consistent with the File and History buttons, which also open centered modals. The dialog backdrop is a near-transparent 50% black tint with no blur (`#display-settings-modal::backdrop`), so reading panel content stays visible while adjusting settings. The dialog has two groups separated by a rule: appearance settings (theme, column width, font size) and reading mode (Define toggle).

| Setting | Storage | Notes |
|---|---|---|
| API keys | `krashen_settings.apiKeys` | Per provider; saved on blur |
| Model overrides | `krashen_settings.models` | Per provider; saved on blur |
| Theme | `krashen_settings.ui.theme` | Saved on change; applied immediately |
| Column width | `krashen_settings.ui.maxWidth` / `maxWidthValue` | Saved on change |
| Font size | `krashen_settings.ui.fontSize` | Select (Small / Medium / Large) in Settings modal; saved on change |
| Define mode | session only | Checkbox in Settings modal; resets to off on page load |

### 4.5 Vocabulary features toggle

`settings.vocabEnabled` (boolean, per-profile, default `false` for new profiles). Lives at the top of the Vocab tab. When `false`, the `#vocab-features` div is hidden — no word list, no Save to vocab. Define still works for occasional lookups. Existing profiles without the key default to `true`.

### 4.6 Prompt debug

A collapsible `<details>` element ("Last prompt sent to LLM") at the bottom of the Configure tab. Populated after every generation with the exact system and user prompts sent. No persistent toggle — collapsed by default, resets on reload.

### 4.7 Tooltips

Every form control (inputs, selects, checkboxes, buttons) carries a `title` attribute with a plain-language description. Labels mirror the same tooltip so hovering anywhere on a row shows help text. Inline hint paragraphs and `<small>` blocks are not used — all supplementary text lives in tooltips.

### 4.8 Export / import

**File modal** (toolbar → File button): two sections separated by a rule.
- **Open** — title input, paste area, load-from-file button, Display button. Replaces the former standalone Load Text modal.
  - Text that starts with a Krashen frontmatter block (i.e. a piece saved via Save as → .md) is parsed by `parseKrashenMarkdown()` (`js/import.js`): the `# Title` line fills the title, and topic, CEFR, dialect and date are restored into the metadata bar and the History entry instead of appearing as body text. Anything else (plain `.txt`, pasted text, a library `.md`) is displayed as-is.
  - Loading a file always overwrites the title input with the file's parsed title, or the filename if it has none. A title typed before pressing Display still wins.
- **Save as** — Markdown (.md) and HTML (.html) export buttons, disabled until a piece is loaded. Downloading either closes nothing; the modal stays open. The HTML export is a self-contained file with inline CSS and no JavaScript. It follows the reader's OS light/dark appearance when opened (`prefers-color-scheme`), not the app's Theme setting at export time, using Pico's dark palette so it matches the app.

The fullscreen toggle (⤢) is the rightmost button in the reading toolbar, pushed to the far right via `margin-left: auto`. Esc also exits fullscreen.

**History modal:** Library export (JSON / Markdown) and import are available. Profile import/export lives in the profile chip panel.

---

## 5. TTS Playback _(removed from roadmap)_

TTS was scaffolded in v1 and planned for v2 but has been dropped from the roadmap.
See DECISIONS.md for rationale. The `tts.js` stub remains in the codebase but is
inactive and not wired to any UI.

### 5.1 apg-web export _(shipped — see DECISIONS.md 2026-07-31, 2026-08-02, 2026-08-03)_

Distinct from the removed in-app TTS scope above. That decision was about TTS as
*primary* content delivery, competing with curated native-speaker CI audio (Dreaming
Spanish, Pimsleur). This is about *re-exposure*: converting content the user has
already generated and read — already calibrated to their i+1 vocabulary and chosen
topic — into a spoken form for reading-while-listening reinforcement. No native-speaker
audio source can substitute for this, since the content itself is personalized.

**Manual trial (2026-08-02):** confirmed working end-to-end — a generated A1 article
was hand-converted to `apg-web`'s `phrase;duration` format and narrated successfully.

**Implementation (2026-08-03):** an "Export for apg-web (.txt)" button in the File
modal's Save-as row (`#export-apgweb-btn`, alongside Markdown/HTML), enabled under the
same conditions as those two. `js/apgWebExport.js` exports a pure function,
`buildApgWebExport(entry, cefrLevel)`, that strips `entry.content`'s lightweight
markdown (see §3 above) back to plain narratable sentences and reformats it into
apg-web's `phrase; duration_in_seconds` file format (`apg-web/README.md` "Phrase File
Format" — `*` for a silence-only line, one entry per line). Krashen itself gains no
TTS/audio code, API key management, or provider dependency — it only produces a text
file; narration happens entirely in the separate `apg-web` project. Naming
throughout (module, function, button id/label, downloaded filename
`krashen-{slug}-apgweb.txt`) explicitly says "apg-web" rather than "audio," so nothing
implies krashen itself processes or generates audio.

- Sentences are split on `[.!?]` followed by whitespace — doesn't special-case
  abbreviations or decimal numbers, acceptable for generated CI prose but not a
  general-purpose tokenizer.
- A silence-only pause line (`*; <duration>`) is inserted between paragraphs (and
  between the title and the first paragraph), not appended as extra duration onto the
  last sentence of a paragraph — keeps every sentence line's own duration uniform and
  the file easy to hand-edit.
- **Pause timing scales with the CEFR level the piece was generated at** (`PAUSE_TIMING_BY_LEVEL`
  in `js/apgWebExport.js`, covering A0–C2). These values are the candidate numbers from
  the 2026-08-02 decision — **explicitly unturned placeholders**, not derived from a
  formula; retune by ear against real samples, in that one table. A0 mirrors A1,
  matching the existing A0/A1 word-cap pairing (DECISIONS.md 2026-06-01). A piece with
  no CEFR level on record (e.g. pasted/imported text) falls back to the A2 values.

**Verified:** 13 unit tests in `tests/apgWebExport.test.js` (lead-in/title/paragraph
pause placement, sentence splitting, bold/italic stripping, bullet and numbered list
handling, heading and horizontal-rule handling, per-level pause scaling, unrecognized-
level fallback, title-only content). Manually verified in-browser: pasted a piece with
bold text, a bullet list, and multiple paragraphs; clicked the export button; captured
the generated blob (via a stubbed `URL.createObjectURL`, so no file actually hit disk
during verification) and confirmed the `phrase; duration` output matched expectations,
including the A2 fallback for a pasted piece with no `config.cefrLevel`.

---

## 6. Vocabulary Tracking

Implemented in v3. Each profile maintains an independent vocabulary store in localStorage (`krashen_{profileId}_vocab`).

### 6.1 Data model (per term)

| Field | Type | Notes |
|---|---|---|
| term | string | **Lemma** (base/dictionary form), lowercased. Store key. |
| forms | string[] | Surface forms encountered via Define (e.g. `["hablé","hablas"]`). Shown in Vocab tab when >1. |
| translations | string[] | Captures variation across lookups |
| firstSeen / lastSeen | timestamp | |
| lookupCount | number | Incremented when the user explicitly uses Define |
| lastLookup | timestamp | |
| contexts | string[] | Up to 3 most recent surrounding paragraph texts |
| inactive | boolean \| undefined | When true, hidden from the default list view; shown only via "Show hidden" toggle |

**Lemma normalisation:** `recordLookup(lemma, surfaceForm, translation, context)` stores entries under the lemma key. The LLM returns the base form via the Define prompt (`LEMMA: ...` / `TRANSLATION: ...` format).

**Legacy entries** (pre-v3.13) keyed by surface form remain valid and display normally; they are not automatically migrated. Users can Clear vocab to start fresh with lemma-keyed entries.

### 6.2 Anki export

A **Export for Anki** button in the Vocab tab generates a tab-separated `.txt` file with one row per active entry: `term\ttranslation\tcontext`. Importable directly into Anki via File → Import. The file is named `krashen-{profile-slug}-anki.txt`.

---

## 7. Out of Scope (reference)

See BRIEF.md § Explicitly Out of Scope.
