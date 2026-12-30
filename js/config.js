export const CEFR_LEVELS = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
export const WORD_CAPS = [550, 1000, 2000, 3000, 5000, 7500];
export const DIALECTS = ['Mexican', 'Rioplatense', 'Castilian', 'Central American', 'Neutral'];
export const PROVIDERS = ['claude', 'openai', 'google'];
export const DEFAULT_MODELS = {
  claude: 'claude-opus-4-8',
  openai: 'gpt-6-luna',
  google: 'gemini-2.5-flash',
};

// Requested piece length in words. 3000 is the documented practical ceiling (SPEC §1.3);
// the output-token budget in js/llm.js caps out a little above it.
export const OUTPUT_LENGTH_MIN = 50;
export const OUTPUT_LENGTH_MAX = 3000;
export const SENTENCE_LENGTH_MIN = 1;
export const SENTENCE_LENGTH_MAX = 100;

// Strict by design: only plain digits are accepted. parseInt() would read "1,500" as 1
// and "12abc" as 12, silently turning a typo into a different request.
export function parseOutputLength(raw) {
  if (typeof raw !== 'string') return NaN;
  const trimmed = raw.trim();
  return /^\d+$/.test(trimmed) ? Number(trimmed) : NaN;
}

// Unlike the total length, the sentence limit can be left blank.
export function parseSentenceLengthCeiling(raw) {
  if (typeof raw === 'string' && raw.trim() === '') return null;
  return parseOutputLength(raw);
}

export const DEFAULT_CONFIG = {
  cefrLevel: 'A2',
  wordCap: 1000,
  targetLanguage: 'Spanish',
  targetDialect: 'Neutral',
  nativeLanguage: 'English',
  knownStrongAreas: '',
  tenseFocus: [],
  sentenceLengthCeiling: null,
  connectorDensity: 'Normal',
  includeWords: '',
  excludeWords: '',
  topic: '',
  outputLength: 700,
  narrativePerson: '3rd',
  outputFormat: 'Single story',
  provider: 'openai',
};

export function validateConfig(config) {
  const errors = [];

  if (!config.topic || !config.topic.trim()) {
    errors.push('topic is required');
  }

  if (!CEFR_LEVELS.includes(config.cefrLevel)) {
    errors.push(`CEFR level must be one of: ${CEFR_LEVELS.join(', ')}`);
  }

  if (!WORD_CAPS.includes(config.wordCap)) {
    errors.push(`word cap must be one of: ${WORD_CAPS.join(', ')}`);
  }

  if (!config.targetLanguage || !config.targetLanguage.trim()) {
    errors.push('target language is required');
  }

  if (!PROVIDERS.includes(config.provider)) {
    errors.push(`provider must be one of: ${PROVIDERS.join(', ')}`);
  }

  const length = config.outputLength;
  if (!Number.isInteger(length) || length < OUTPUT_LENGTH_MIN || length > OUTPUT_LENGTH_MAX) {
    errors.push(`length must be a whole number from ${OUTPUT_LENGTH_MIN} to ${OUTPUT_LENGTH_MAX} (digits only)`);
  }

  const ceiling = config.sentenceLengthCeiling;
  if (ceiling != null && (!Number.isInteger(ceiling) || ceiling < SENTENCE_LENGTH_MIN || ceiling > SENTENCE_LENGTH_MAX)) {
    errors.push(`sentence length ceiling must be a whole number from ${SENTENCE_LENGTH_MIN} to ${SENTENCE_LENGTH_MAX} (digits only)`);
  }

  return { valid: errors.length === 0, errors };
}
