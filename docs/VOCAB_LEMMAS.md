# How Vocab Handles Conjugations and Infinitives

*Analysis as of v5.7.1 (2026-12-05).*

## Summary

Krashen does no morphological analysis of its own. There is no stemmer, no conjugation
table, and no lemmatization library. Instead, every Define lookup asks the LLM for the
word's base (dictionary) form alongside the translation, and the vocab store is keyed by
that lemma. Conjugated and inflected forms the user has looked up are recorded in a
per-entry `forms` list.

## The flow

### 1. Define prompt requests a lemma — `js/prompt.js` (`buildDefinePrompt`)

The system prompt requires an exact two-line reply:

```
LEMMA: <base/dictionary form>
TRANSLATION: <translation of the selected text>
```

For a single word, the lemma is described as "the base/dictionary form of the word." If
the selection contains a space, it is treated as a phrase, and the lemma is instead "the
full phrase in canonical form ... (keep all words; do not reduce to a single headword)."
So `o sea` stays `o sea`, while `hablé` should come back as `hablar`.

### 2. Parsing — `js/prompt.js` (`parseDefineResponse`)

Regexes extract the `LEMMA:` and `TRANSLATION:` lines, and the lemma is lowercased. If
either line is missing, it returns `{ lemma: null, translation: <whole reply> }`.

### 3. Popup and save — `js/app.js` (`applyDefineResult`)

If the lemma is null, the code uses the selection itself (lowercased) as the lemma. When
the lemma differs from the selection, the popup shows `base: <lemma>`. The function then
calls `recordLookup(lemma, surfaceForm, translation, context)`, either automatically
(autosave) or when the user clicks "Save to vocab." This happens only when vocab is
enabled.

### 4. Storage — `js/vocab.js` (`recordLookup`)

Entries are keyed by the normalized lemma (lowercased, with surrounding punctuation
trimmed). Each new surface form is appended to `entry.forms`. Looking up `hablo`, `hablé`,
and `hablas` therefore produces a single entry:

```
hablar → forms: ["hablo", "hablé", "hablas"], lookupCount: 3
```

### 5. Display — `js/ui.js`

The Vocab tab shows the lemma, followed by any other forms the user has looked up.

## History

- **v3.13 (2026-06-05):** Lemma keying introduced (see `docs/DECISIONS.md`). Rationale:
  getting the lemma from the LLM adds no extra API call, since the Define call already
  happens, and it avoids adding a lemmatization library. Entries created before v3.13 are
  keyed by the surface form and were never migrated.
- **v5.1.0 (2026-06-08):** `recordSeen` was removed along with the i+1 hint system. It
  credited lemmas when known inflected forms appeared in generated stories. Since then,
  Define lookups are the only way an entry's lemma or forms get updated.

## Known gaps

### Translation is of the selected form, not of the lemma

The prompt translates exactly the selected text, so `hablé` returns "I spoke." That
translation is stored in `translations[]` on the `hablar` entry. Anki export
(`js/ui.js`, `export-anki-btn` handler) writes `term` plus `translations[0]`, so a card
can read `hablar → I spoke`, whichever form happened to be looked up first.

*Possible fix:* have the prompt also return a gloss for the lemma itself (for example, a
`LEMMA_TRANSLATION:` line) and use it in the export.

### Anki context sentence usually falls back for conjugated verbs

`extractContextSentence(paragraph, e.term)` (`js/display.js`) searches the saved
paragraph for the lemma. A conjugated form usually doesn't contain the infinitive (`hablé`
does not contain `hablar`), so the search fails and the function returns the first 120
characters of the paragraph.

*Possible fix:* search for the entry's `forms` as well as `term`.

### Lemma quality depends on the model

The LLM's lemma is not validated. Reflexive verbs and verbs with attached pronouns are
where the lemma is most likely to vary (`levantarse` vs. `levantar`, `dímelo` →
`decir`?). Inconsistent answers split one verb across separate entries, and nothing in
the code resolves which form should win.

### Multi-word selections

"Canonical form" for a phrase is loosely defined. A conjugated phrase such as `se puso a
llorar` may come back as `ponerse a llorar` or unchanged, depending on the model. A
compound tense selected as a phrase (`he hablado`) is stored under the whole phrase and
does not merge with `hablar`.

### Define cache key ignores language settings

`js/defineCache.js` keys results on (pieceId, selection, context), not on the target or native
language, so changing either language while the same piece is displayed reuses the cached result. This is harmless with one language pair. It would matter if the lemma or
translation format changes per language.
