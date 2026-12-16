const OUTPUT_LENGTH_WORDS = { Short: 300, Medium: 700, Long: 1200 };

// These describe language only. Subject matter is deliberately not limited by level:
// the reader is an adult at every level (see Output Requirements).
const CEFR_DESCRIPTIONS = {
  A0: 'Complete beginner. Only the 50–100 most basic words (greetings, numbers, colors, ser/estar/tener/ir). Present tense only. Sentences of 3–5 words maximum. One idea per sentence.',
  A1: 'Beginner. Basic high-frequency vocabulary only. Present tense; ir a + infinitive for near future. Very short simple sentences, one idea per sentence.',
  A2: 'Elementary. Common everyday vocabulary. Pretérito indefinido and imperfecto for past events. Short clear sentences with basic connectors (y, pero, porque, cuando). No idioms outside dialogue.',
  B1: 'Intermediate. Broad everyday vocabulary. Pretérito, imperfecto, futuro simple, condicional simple. Varied subordination with standard discourse connectors. Abstract ideas introduced simply and directly.',
  B2: 'Upper-intermediate. Wide vocabulary including some idiomatic expressions and less common words. Subjunctive in common contexts (ojalá, para que, cuando + subjunctive). Complex sentences with varied subordination. Abstract topics handled with nuance.',
  C1: 'Advanced. High density of sophisticated vocabulary throughout — collocations, low-frequency words, idiomatic expressions, and precise register-appropriate word choices at every turn, not just occasionally. Fluent, varied sentence architecture. Subjunctive in varied and less predictable contexts; conditional, concessive, and relative clauses; ellipsis and implicit reference. The register must be unmistakably C1 — not "careful B2". Analytical or argumentative depth even in narrative content. Abstract, professional, or literary topics.',
  C2: 'Mastery level. Use rare, domain-specific, and low-frequency vocabulary; rich collocations; words chosen for subtle connotation. Deploy the full grammatical range: subjunctive in all moods (present, imperfect, pluperfect, and future subjunctive where appropriate), stylistic inversion, complex nominal clauses, ellipsis, anaphora. Prose must have rhetorical sophistication: varied register, literary devices, irony, and implied meaning. High information density; abstract, technical, or culturally layered content. The text must read as written by a highly educated native speaker and genuinely challenge an advanced learner.',
};

// Grammar (voseo, vosotros) and everyday regional vocabulary apply throughout; slang is
// confined to informal dialogue so it doesn't saturate the prose.
const DIALECT_DESCRIPTIONS = {
  Mexican:
    'Mexican Spanish. Use Mexican vocabulary and usage consistently (e.g. carro, celular, platicar, ahorita, ¿mande?). Tuteo (tú) for informal address; usted for formal. No vosotros, no Peninsular vocabulary (vale, tío as slang, coger in neutral sense). Colloquial slang and exclamations (órale, chido, neta, güey, ¡híjole!, ¡no manches!) belong in informal dialogue, used sparingly.',
  Rioplatense:
    'Rioplatense Spanish (Buenos Aires / Río de la Plata). Voseo is mandatory throughout — use vos with its correct verb forms: vos tenés, vos sos, vos podés, vos querés (never tú tienes, tú eres). Use Rioplatense vocabulary consistently (e.g. colectivo, heladera, valija, pollera). Italian-influenced intonation shapes the sentence rhythm. No vosotros, no Mexican regionalisms. Colloquial slang and fillers (che, boludo/a, laburo, pibe/piba, copado/a, morfar, fiaca, quilombo) belong in informal dialogue, used sparingly.',
  Castilian:
    'Castilian Spanish (Spain). Use vosotros/vosotras for 2nd person plural with correct conjugations (vosotros tenéis, vosotros sois, vosotros podéis). Use Peninsular vocabulary consistently (e.g. coche, móvil, ordenador, vale, and coger in its neutral sense, to take/grab). No voseo, no Latin American regionalisms. Colloquial slang and exclamations (tío/tía as address, guay, mola, joder, hostia, macho) belong in informal dialogue, used sparingly.',
  'Central American':
    'Central American Spanish. Clear, neutral register without the stronger markers of Mexican or Rioplatense. Voseo is accepted and used in informal register in Guatemala, Nicaragua, and Costa Rica (vos tenés, vos sos). Avoid strong regional vocabulary from other dialects. Keep the register accessible and pan-Central American.',
  Neutral:
    'Neutral Latin American Spanish — the educated, formal standard used in broadcasting, textbooks, and formal writing across Latin America. No regional markers: no vosotros, no voseo, no Mexican or Rioplatense slang. Clear, precise, geographically unmarked prose. Appropriate when the content must be understood by speakers from any Spanish-speaking country.',
};

const NARRATIVE_PERSON_LABELS = {
  '1st': 'first person',
  '2nd': 'second person (tú)',
  '3rd': 'third person',
};

// Formats that mark turns with labels (Speaker A:, Q:/A:) rather than prose dialogue.
const LABELLED_TURN_FORMATS = new Set(['Crosstalk script', 'Q&A']);

// sf-audit D-029 / D-036: name no specific mark, since the convention differs by language
// (dash in Spanish, quotation marks in English or German). Ask for the target language's own.
function dialogueRule(config) {
  const noHyphen = 'Never start a line of dialogue with a hyphen (-).';
  if (LABELLED_TURN_FORMATS.has(config.outputFormat)) {
    return `- Keep the speaker labels this format uses for each turn. ${noHyphen}`;
  }
  return `- If there is dialogue, use the dialogue punctuation of printed ${config.targetLanguage} fiction, ` +
    `one speaker turn per paragraph. ${noHyphen}`;
}

const SLANG_FREE_NARRATION_LEVELS = new Set(['A0', 'A1', 'A2']);

function narrationRule(config) {
  if (!SLANG_FREE_NARRATION_LEVELS.has(config.cefrLevel) && config.outputFormat !== 'Article') return '';
  return `- Keep narration free of slang and idioms; at most an occasional regional expression in dialogue.\n`;
}

export function buildSystemPrompt(config) {
  const parts = [];

  parts.push(
    `You are an expert ${config.targetLanguage} language content generator specializing ` +
    `in comprehensible input (CI) for language learners.`
  );

  const cefrDesc    = CEFR_DESCRIPTIONS[config.cefrLevel] ?? '';
  const dialectDesc = DIALECT_DESCRIPTIONS[config.targetDialect] ?? '';
  const vocabCapLine = config.cefrLevel === 'C2'
    ? `- Vocabulary: no frequency restriction — rare and low-frequency words are expected at this level`
    : `- Vocabulary: restrict to the ${config.wordCap} most common ${config.targetLanguage} words`;
  const sentenceLengthLine = config.sentenceLengthCeiling !== null && config.sentenceLengthCeiling !== undefined
    ? `\n- Maximum sentence length: ${config.sentenceLengthCeiling} words`
    : '';

  parts.push(
    `## Language and Level\n` +
    `- Target language: ${config.targetLanguage}\n` +
    `- Dialect/variety: ${config.targetDialect}${dialectDesc ? ` — ${dialectDesc}` : ''}\n` +
    narrationRule(config) +
    `- CEFR level: ${config.cefrLevel}${cefrDesc ? ` — ${cefrDesc}` : ''}\n` +
    vocabCapLine + sentenceLengthLine + `\n` +
    `- Learner's native language: ${config.nativeLanguage} — watch for false cognates and interference patterns`
  );

  if (config.tenseFocus && config.tenseFocus.length > 0) {
    parts.push(
      `## Grammar Focus\n` +
      `- Tenses/structures to use: ${config.tenseFocus.join(', ')}`
    );
  }

  if (config.connectorDensity === 'High') {
    parts.push(
      `## Connector Density\n` +
      `- Use a high density of discourse connectors: pero, así que, sin embargo, porque, aunque, entonces, por eso, además, etc.`
    );
  } else if (config.connectorDensity === 'Low') {
    parts.push(
      `## Connector Density\n` +
      `- Minimize discourse connectors; keep sentences simple and direct.`
    );
  }

  if (config.knownStrongAreas && config.knownStrongAreas.trim()) {
    parts.push(`## Learner Notes\n- ${config.knownStrongAreas}`);
  }

  parts.push(
    `## Output Requirements\n` +
    `- The reader is an adult. The CEFR level limits the language, never the subject: keep the topic as serious, ` +
    `specific and interesting as it deserves, unless the topic itself asks for something simpler (e.g. a children's fable).\n` +
    `- Treat the topic as the brief: keep everything it specifies and invent only what it leaves open.\n` +
    `- Prefer concrete details (named objects, times, places) to general statements.\n` +
    `- Produce natural, engaging content calibrated to the level above.\n` +
    `- Do not include translations, glosses, or explanatory notes.\n` +
    `- Output only the piece itself: no introduction, notes or closing remarks.\n` +
    `- Preserve paragraph structure and punctuation appropriate to ${config.targetLanguage}.\n` +
    dialogueRule(config)
  );

  return parts.join('\n\n');
}

const FORMAT_NOTES = {
  'Single story':
    'Continuous prose narrative.',
  'Article':
    'Informational prose, not a story: no invented plot. Open with a concrete case (a specific event, object or person), then explain. ' +
    'Each paragraph adds one new point that builds on the last; real people and examples are welcome. ' +
    'Use the real term for a thing once, then make its meaning clear from context. ' +
    'Write only what you are confident is true: no invented dates, numbers, quotations, studies or names; leave out or write around anything uncertain. ' +
    'If the topic supplies facts or figures, use only those, add no trends or comparisons they do not support, and say plainly in the text what they cannot tell us.',
  'Dialogue only':
    'A conversation between two or more characters, with no narrative prose.',
  'Q&A':
    'Question-and-answer pairs, like an interview or FAQ.',
  'Crosstalk script':
    'A script for two speakers, each turn labelled with the speaker\'s name, written to be read aloud by two people. ' +
    'If there are two people in the topic, they are the speakers, not onlookers describing them.',
};

// Only Single story has a narrator.
const NARRATED_FORMATS = new Set(['Single story']);

const STORY_FORMATS = new Set(['Single story', 'Dialogue only', 'Crosstalk script']);
const STORY_NOTE =
  'Give characters wants that pull against each other; show feelings through what people do and say rather than naming them; ' +
  'end with an outcome that follows from events, with no stated moral unless the topic asks for one.';

export function buildUserPrompt(config) {
  const wordCount = typeof config.outputLength === 'number'
    ? config.outputLength
    : (OUTPUT_LENGTH_WORDS[config.outputLength] ?? 700);

  const personLabel = NARRATIVE_PERSON_LABELS[config.narrativePerson] ?? config.narrativePerson;

  const lines = [
    `Topic: ${config.topic}`,
    `Format: ${config.outputFormat}`,
    `Approximate length: ${wordCount} words — treat this as a firm target: write the full length requested, do not stop early to wrap up quickly. ` +
      `Reach it with substance (scenes, examples, detail), never with recaps, summaries or repetition.`,
  ];

  if (NARRATED_FORMATS.has(config.outputFormat)) {
    lines.push(`Narrative person: ${personLabel} (${config.narrativePerson})`);
  }

  if (FORMAT_NOTES[config.outputFormat]) {
    lines.push(`Format note: ${FORMAT_NOTES[config.outputFormat]}`);
  }

  if (STORY_FORMATS.has(config.outputFormat)) {
    lines.push(`Story note: ${STORY_NOTE}`);
  }

  if (config.includeWords && config.includeWords.trim()) {
    lines.push(`Must include these words/phrases (woven in naturally): ${config.includeWords}`);
  }

  if (config.excludeWords && config.excludeWords.trim()) {
    lines.push(`Must exclude these words/phrases: ${config.excludeWords}`);
  }

  lines.unshift('Begin your response with a title on its own line in this exact format: ## Your Title Here');

  return lines.join('\n');
}

// Swaps embedded double quotes for single quotes so selection/context text can
// never prematurely close the outer "..." delimiter the prompt wraps it in.
function escapeForPrompt(str) {
  return str.replace(/"/g, "'");
}

export function buildDefinePrompt(selection, context, targetLanguage, nativeLanguage) {
  const isPhrase   = selection.trim().includes(' ');
  const hasContext = context && context.trim() && context.trim() !== selection.trim();
  const lemmaNote  = isPhrase
    ? `the full phrase in canonical form in ${targetLanguage} (keep all words; do not reduce to a single headword)`
    : `the base/dictionary form of the word in ${targetLanguage}`;
  const safeSelection = escapeForPrompt(selection);
  const safeContext   = escapeForPrompt(context.trim());
  return {
    system:
      `You are a ${targetLanguage}–${nativeLanguage} dictionary. ` +
      `When context is given in parentheses, it exists only to disambiguate the sense of the quoted ` +
      `text (e.g. which meaning of an ambiguous word applies) — it is not text to translate. ` +
      `TRANSLATION must translate only the exact quoted text: never add, infer, or borrow words from ` +
      `the context, even if the quoted text reads as an incomplete fragment on its own. Even if the ` +
      `quoted text spans multiple sentences, write the TRANSLATION as a single line with no line breaks. ` +
      `Reply in exactly this format (two lines, no other text):\n` +
      `LEMMA: <${lemmaNote}>\n` +
      `TRANSLATION: <the ${nativeLanguage} translation of the quoted text>`,
    user: hasContext
      ? `"${safeSelection}" (context: "${safeContext}")`
      : `"${safeSelection}"`,
  };
}

export function parseDefineResponse(raw) {
  const text       = raw.trim();
  const lemmaMatch = text.match(/^LEMMA:\s*(.+)$/m);
  // [\s\S]+ (not .+) so a TRANSLATION that spans multiple lines — e.g. the model
  // translating a multi-sentence selection sentence-by-sentence — isn't truncated
  // at the first line break.
  const transMatch = text.match(/^TRANSLATION:\s*([\s\S]+)/m);
  if (lemmaMatch && transMatch) {
    const translation = transMatch[1].trim().replace(/\n?```\s*$/, '').trim();
    return {
      lemma: lemmaMatch[1].trim().toLowerCase(),
      translation,
    };
  }
  return { lemma: null, translation: text };
}
