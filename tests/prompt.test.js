import { describe, it, expect } from 'vitest';
import { buildSystemPrompt, buildUserPrompt, buildDefinePrompt, parseDefineResponse } from '../js/prompt.js';
import { DEFAULT_CONFIG } from '../js/config.js';

const base = () => ({
  ...DEFAULT_CONFIG,
  topic: 'a dog and a boy explore a forest',
  cefrLevel: 'A2',
  wordCap: 1000,
  targetLanguage: 'Spanish',
  targetDialect: 'Mexican',
  tenseFocus: ['pretérito', 'imperfecto'],
  connectorDensity: 'High',
  outputLength: 'Medium',
  outputFormat: 'Single story',
  narrativePerson: '3rd',
});

describe('buildSystemPrompt', () => {
  it('includes CEFR level', () => {
    expect(buildSystemPrompt(base())).toContain('A2');
  });

  it('includes word cap', () => {
    expect(buildSystemPrompt(base())).toContain('1000');
  });

  it('includes target language', () => {
    expect(buildSystemPrompt(base())).toContain('Spanish');
  });

  // D-029 / D-036: dialogue punctuation follows the target language, never a leading hyphen.
  it('asks for the target language\'s own dialogue punctuation', () => {
    const prompt = buildSystemPrompt(base());
    expect(prompt).toContain('dialogue punctuation of printed Spanish fiction');
    expect(prompt).toContain('one speaker turn per paragraph');
  });

  it('forbids starting a line of dialogue with a hyphen', () => {
    expect(buildSystemPrompt(base())).toMatch(/never start a line of dialogue with a hyphen/i);
  });

  it('names the actual target language in the dialogue rule, not Spanish', () => {
    const prompt = buildSystemPrompt({ ...base(), targetLanguage: 'German' });
    expect(prompt).toContain('dialogue punctuation of printed German fiction');
    expect(prompt).not.toContain('printed Spanish');
  });

  it.each(['Crosstalk script', 'Q&A'])('for %s, keeps the format\'s speaker labels instead of the fiction rule', (format) => {
    const prompt = buildSystemPrompt({ ...base(), outputFormat: format });
    expect(prompt).not.toContain('printed Spanish fiction');
    expect(prompt).toMatch(/speaker labels/i);
    expect(prompt).toMatch(/never start a line of dialogue with a hyphen/i);
  });

  it('includes dialect', () => {
    expect(buildSystemPrompt(base())).toContain('Mexican');
  });

  it('includes tense focus entries', () => {
    const prompt = buildSystemPrompt(base());
    expect(prompt).toContain('pretérito');
    expect(prompt).toContain('imperfecto');
  });

  it('includes connector instruction when density is High', () => {
    expect(buildSystemPrompt(base())).toMatch(/connector|pero|así que|sin embargo/i);
  });

  it('includes native language', () => {
    const config = { ...base(), nativeLanguage: 'French' };
    expect(buildSystemPrompt(config)).toContain('French');
  });

  it('does not include TTS instructions when TTS params are at defaults', () => {
    const prompt = buildSystemPrompt(base());
    expect(prompt).not.toMatch(/text.to.speech|TTS|pause mark/i);
  });

  it('includes sentence length ceiling when set', () => {
    const config = { ...base(), sentenceLengthCeiling: 12 };
    expect(buildSystemPrompt(config)).toContain('12');
  });

  it('places the sentence length ceiling inside the Language and Level section', () => {
    const prompt = buildSystemPrompt({ ...base(), sentenceLengthCeiling: 12 });
    const sectionStart = prompt.indexOf('## Language and Level');
    const sectionEnd = prompt.indexOf('\n\n## ', sectionStart);
    const section = prompt.slice(sectionStart, sectionEnd === -1 ? undefined : sectionEnd);
    expect(section).toContain('- Maximum sentence length: 12 words');
  });

  it.each([
    ['with tense focus', base()],
    ['without tense focus', { ...base(), tenseFocus: [] }],
  ])('gives every section a heading %s', (_label, config) => {
    const prompt = buildSystemPrompt({ ...config, sentenceLengthCeiling: 12 });
    // Assumes prompt sections are single-paragraph; blank lines are the section separators.
    const sections = prompt.split('\n\n').slice(1);
    expect(sections.length).toBeGreaterThan(0);
    for (const section of sections) {
      expect(section).toMatch(/^## /);
    }
  });

  it('omits sentence length ceiling when null', () => {
    const config = { ...base(), sentenceLengthCeiling: null };
    const prompt = buildSystemPrompt(config);
    expect(prompt).not.toContain('Maximum sentence length');
  });

  it('works with a non-Spanish target language', () => {
    const config = { ...base(), targetLanguage: 'Latin', targetDialect: 'Neutral' };
    expect(buildSystemPrompt(config)).toContain('Latin');
  });

  it('includes a CEFR level description for every level', () => {
    const levels = ['A0','A1','A2','B1','B2','C1','C2'];
    levels.forEach(level => {
      const prompt = buildSystemPrompt({ ...base(), cefrLevel: level });
      expect(prompt).toContain(level);
      // description must be non-trivially present
      expect(prompt.length).toBeGreaterThan(200);
    });
  });

  it('suppresses word cap instruction at C2', () => {
    const prompt = buildSystemPrompt({ ...base(), cefrLevel: 'C2', wordCap: 7500 });
    expect(prompt).not.toContain('7500');
    expect(prompt).toMatch(/no frequency restriction/i);
  });

  it('includes word cap for non-C2 levels', () => {
    const prompt = buildSystemPrompt({ ...base(), cefrLevel: 'B2', wordCap: 3000 });
    expect(prompt).toContain('3000');
    expect(prompt).not.toMatch(/no frequency restriction/i);
  });

  it('C2 description mentions rare vocabulary and subjunctive moods', () => {
    const prompt = buildSystemPrompt({ ...base(), cefrLevel: 'C2' });
    expect(prompt).toMatch(/rare/i);
    expect(prompt).toMatch(/subjunctive/i);
  });

  it('C1 description mentions density and unmistakably C1', () => {
    const prompt = buildSystemPrompt({ ...base(), cefrLevel: 'C1' });
    expect(prompt).toMatch(/density/i);
    expect(prompt).toMatch(/unmistakably/i);
  });

  it('includes dialect description for Mexican', () => {
    const prompt = buildSystemPrompt({ ...base(), targetDialect: 'Mexican' });
    expect(prompt).toMatch(/órale|ahorita|chido/i);
  });

  it('includes dialect description for Rioplatense', () => {
    const prompt = buildSystemPrompt({ ...base(), targetDialect: 'Rioplatense' });
    expect(prompt).toMatch(/voseo|vos tenés/i);
  });

  it('includes dialect description for Castilian', () => {
    const prompt = buildSystemPrompt({ ...base(), targetDialect: 'Castilian' });
    expect(prompt).toMatch(/vosotros/i);
  });

  it('includes dialect description for Neutral', () => {
    const prompt = buildSystemPrompt({ ...base(), targetDialect: 'Neutral' });
    expect(prompt).toMatch(/neutral/i);
  });

  it('includes dialect description for Central American', () => {
    const prompt = buildSystemPrompt({ ...base(), targetDialect: 'Central American' });
    expect(prompt).toMatch(/central american/i);
  });
});

describe('buildUserPrompt', () => {
  it('includes the topic', () => {
    expect(buildUserPrompt(base())).toContain('a dog and a boy explore a forest');
  });

  it('includes output format', () => {
    expect(buildUserPrompt(base())).toContain('Single story');
  });

  it('includes approximate word count for Medium length', () => {
    expect(buildUserPrompt(base())).toMatch(/700|medium/i);
  });

  it('states the length as a firm target rather than a loose approximation', () => {
    // Regression guard: the LLM has undershot large requests (e.g. asked for 2500
    // words, returned ~456) — the instruction needs to discourage stopping early,
    // not just state a number.
    const config = { ...base(), outputLength: 2500 };
    expect(buildUserPrompt(config)).toMatch(/2500 words.*(firm|do not stop|full length)/is);
  });

  it('includes narrative person', () => {
    expect(buildUserPrompt(base())).toMatch(/third.person|3rd/i);
  });

  it('includes specific words to include when set', () => {
    const config = { ...base(), includeWords: 'bosque, árbol' };
    expect(buildUserPrompt(config)).toContain('bosque');
  });

  it('includes specific words to exclude when set', () => {
    const config = { ...base(), excludeWords: 'coche' };
    expect(buildUserPrompt(config)).toContain('coche');
  });

  it('omits include/exclude instructions when fields are empty', () => {
    const config = { ...base(), includeWords: '', excludeWords: '' };
    const prompt = buildUserPrompt(config);
    expect(prompt).not.toMatch(/must include|must exclude|avoid using/i);
  });

  it('Article format includes expository format note', () => {
    const config = { ...base(), outputFormat: 'Article' };
    expect(buildUserPrompt(config)).toMatch(/expository|informational|educational/i);
  });

  it('Article format omits narrative person', () => {
    const config = { ...base(), outputFormat: 'Article' };
    expect(buildUserPrompt(config)).not.toMatch(/narrative person|third.person|3rd/i);
  });

  it('instructs the LLM to begin with a ## title line', () => {
    expect(buildUserPrompt(base())).toMatch(/##\s|title/i);
  });
});

describe('buildSystemPrompt — no vocab injection', () => {
  it('does not inject any vocabulary constraints block', () => {
    const prompt = buildSystemPrompt(base());
    expect(prompt).not.toMatch(/known vocabulary|re-expose|Vocabulary Constraints/i);
  });

  it('takes only a config argument', () => {
    expect(() => buildSystemPrompt(base())).not.toThrow();
  });
});

// Prompt-quality changes from the Simply Fluent audit (sf-audit/REPORT.md items 1, 2 and 4).
describe('prompt quality — adult reader', () => {
  const system = overrides => buildSystemPrompt({ ...DEFAULT_CONFIG, topic: 'x', ...overrides });

  it('says the level limits the language, not the subject', () => {
    expect(system()).toMatch(/reader is an adult/);
    expect(system()).toMatch(/limits the language, never the subject/);
  });

  it.each(['A0', 'A1', 'A2', 'B1'])('%s no longer restricts the subject matter', level => {
    expect(system({ cefrLevel: level })).not.toMatch(/Topics:|Abstract topics/);
  });

  it('A2 still teaches both past tenses', () => {
    expect(system({ cefrLevel: 'A2' })).toMatch(/Pretérito indefinido and imperfecto/);
  });

  it.each([['A1', 8], ['A2', 10]])('%s asks for short sentences', (level, words) => {
    expect(system({ cefrLevel: level })).toContain(`most under ${words} words`);
  });

  it('keeps to the topic, asks for concrete detail, and outputs only the piece', () => {
    expect(system()).toMatch(/Treat the topic as the brief/);
    expect(system()).toMatch(/Use a few concrete details/);
    expect(system()).toMatch(/Output only the piece itself/);
  });
});

describe('prompt quality — slang', () => {
  const NARRATION_RULE = /Keep narration free of slang and idioms/;
  const system = overrides => buildSystemPrompt({ ...DEFAULT_CONFIG, topic: 'x', ...overrides });

  it.each(['A0', 'A1', 'A2'])('%s stories keep slang out of the narration', level => {
    expect(system({ cefrLevel: level })).toMatch(NARRATION_RULE);
  });

  it('articles keep slang out at every level', () => {
    expect(system({ cefrLevel: 'C1', outputFormat: 'Article' })).toMatch(NARRATION_RULE);
  });

  it('B1 and higher stories do not get the rule', () => {
    expect(system({ cefrLevel: 'B1' })).not.toMatch(NARRATION_RULE);
  });

  it.each(['Mexican', 'Rioplatense', 'Castilian'])('%s slang belongs in informal dialogue, sparingly', dialect => {
    expect(system({ targetDialect: dialect })).toMatch(/belong in informal dialogue: include two or three where they fit/);
  });

  it('never asks the Neutral dialect for regional expressions', () => {
    expect(system({ targetDialect: 'Neutral', cefrLevel: 'A1' })).not.toMatch(/include two or three/);
  });

  it('keeps dialect grammar mandatory', () => {
    expect(system({ targetDialect: 'Rioplatense' })).toMatch(/Voseo is mandatory throughout/);
    expect(system({ targetDialect: 'Castilian' })).toMatch(/Use vosotros\/vosotras/);
  });
});

describe('prompt quality — user prompt by format', () => {
  const user = (outputFormat, overrides) =>
    buildUserPrompt({ ...DEFAULT_CONFIG, topic: 'x', outputFormat, ...overrides });
  const ALL_FORMATS = ['Single story', 'Article', 'Dialogue only', 'Q&A', 'Crosstalk script'];

  it.each(ALL_FORMATS)('%s: describes the format to the model', format => {
    expect(user(format)).toMatch(/Format note: \S/);
  });

  it.each(ALL_FORMATS)('%s: keeps the firm length target and asks for substance, not padding', format => {
    expect(user(format)).toMatch(/firm target/);
    expect(user(format)).toMatch(/never with recaps, summaries or repetition/);
  });

  it.each(['Single story', 'Dialogue only', 'Crosstalk script'])('%s: gets the story note', format => {
    expect(user(format)).toMatch(/Story note: .*no stated moral/);
  });

  it.each(['Article', 'Q&A'])('%s: does not get the story note', format => {
    expect(user(format)).not.toMatch(/Story note/);
  });

  it('stories let key moments happen in dialogue, close to one character', () => {
    expect(user('Single story')).toMatch(/key moments happen in spoken dialogue/);
    expect(user('Single story')).toMatch(/Stay close to one character/);
  });

  // "Show, don't name" made beginner stories read like reports.
  it.each(['A0', 'A1', 'A2'])('%s stories name feelings plainly', cefrLevel => {
    expect(user('Single story', { cefrLevel })).toMatch(/Name feelings plainly/);
  });

  it('B1 and higher stories do not get that rule', () => {
    expect(user('Single story', { cefrLevel: 'B1' })).not.toMatch(/Name feelings plainly/);
  });

  it('sends the narrative person only for Single story', () => {
    const withPerson = ALL_FORMATS.filter(format => /Narrative person/.test(user(format)));
    expect(withPerson).toEqual(['Single story']);
  });

  it('Article: asks for a plain, concrete explanation and forbids invented facts', () => {
    expect(user('Article')).toMatch(/friendly, well-informed person.*Open with something concrete/);
    expect(user('Article')).toMatch(/Invent no dates, numbers, quotations, studies or names/);
  });

  it('Crosstalk script: the speakers are the people in the topic', () => {
    expect(user('Crosstalk script')).toMatch(/two people in the topic/);
  });
});

describe('buildDefinePrompt', () => {
  it('includes the selected word in the user prompt', () => {
    const { user } = buildDefinePrompt('corrió', 'El perro corrió.', 'Spanish', 'English');
    expect(user).toContain('corrió');
  });

  it('includes the target language in the system prompt', () => {
    const { system } = buildDefinePrompt('perro', '', 'Spanish', 'English');
    expect(system).toContain('Spanish');
  });

  it('includes the native language in the system prompt', () => {
    const { system } = buildDefinePrompt('perro', '', 'Spanish', 'English');
    expect(system).toContain('English');
  });

  it('includes context when provided and different from selection', () => {
    const { user } = buildDefinePrompt('corrió', 'El perro corrió rápido.', 'Spanish', 'English');
    expect(user).toContain('El perro corrió rápido.');
  });

  it('omits context when not provided', () => {
    const { user } = buildDefinePrompt('perro', '', 'Spanish', 'English');
    expect(user).not.toContain('context');
  });

  it('system prompt requests LEMMA: and TRANSLATION: format', () => {
    const { system } = buildDefinePrompt('corrió', '', 'Spanish', 'English');
    expect(system).toContain('LEMMA:');
    expect(system).toContain('TRANSLATION:');
  });

  it('escapes embedded double quotes so they cannot close the delimiter early', () => {
    const selection = 'la frase "¿Qué me traes?" era común';
    const context    = 'En su comunidad, la frase "¿Qué me traes?" era común. Se usaba cuando alguien quería saber.';
    const { user } = buildDefinePrompt(selection, context, 'Spanish', 'English');
    expect(user).toBe(`"la frase '¿Qué me traes?' era común" (context: "En su comunidad, la frase '¿Qué me traes?' era común. Se usaba cuando alguien quería saber.")`);
    expect(user.match(/"/g)).toHaveLength(4);
  });

  it('does not introduce markup tags into the prompt', () => {
    const { user, system } = buildDefinePrompt('corrió', 'El perro corrió rápido.', 'Spanish', 'English');
    expect(user).not.toContain('<selection>');
    expect(system).not.toContain('<selection>');
  });

  it('instructs that context is for sense disambiguation only', () => {
    const { system } = buildDefinePrompt('pasado algunos', 'habían pasado algunos días sin verse', 'Spanish', 'English');
    expect(system).toMatch(/context.*disambiguat/i);
  });

  it('instructs that TRANSLATION must not add, infer, or borrow words from context', () => {
    const { system } = buildDefinePrompt('pasado algunos', 'habían pasado algunos días sin verse', 'Spanish', 'English');
    expect(system).toMatch(/never add|do not add|must not add/i);
    expect(system).toMatch(/exact quoted text/i);
  });

  it('includes the no-padding instruction even when no context is given', () => {
    const { system } = buildDefinePrompt('perro', '', 'Spanish', 'English');
    expect(system).toMatch(/exact quoted text/i);
  });
});

describe('parseDefineResponse', () => {
  it('parses well-formed LEMMA/TRANSLATION response', () => {
    const { lemma, translation } = parseDefineResponse('LEMMA: hablar\nTRANSLATION: to speak');
    expect(lemma).toBe('hablar');
    expect(translation).toBe('to speak');
  });

  it('lowercases the lemma', () => {
    const { lemma } = parseDefineResponse('LEMMA: Hablar\nTRANSLATION: to speak');
    expect(lemma).toBe('hablar');
  });

  it('falls back gracefully when format is missing', () => {
    const { lemma, translation } = parseDefineResponse('to speak');
    expect(lemma).toBeNull();
    expect(translation).toBe('to speak');
  });

  it('trims whitespace from lemma and translation', () => {
    const { lemma, translation } = parseDefineResponse('LEMMA:  hablar  \nTRANSLATION:  to speak  ');
    expect(lemma).toBe('hablar');
    expect(translation).toBe('to speak');
  });

  it('handles LEMMA=surfaceForm when word is already a base form', () => {
    const { lemma, translation } = parseDefineResponse('LEMMA: perro\nTRANSLATION: dog');
    expect(lemma).toBe('perro');
    expect(translation).toBe('dog');
  });

  it('parses correctly when response is wrapped in a markdown code fence', () => {
    const raw = '```\nLEMMA: hablar\nTRANSLATION: to speak\n```';
    const { lemma, translation } = parseDefineResponse(raw);
    expect(lemma).toBe('hablar');
    expect(translation).toBe('to speak');
  });

  it('falls back gracefully when TRANSLATION line is missing', () => {
    const { lemma, translation } = parseDefineResponse('LEMMA: hablar');
    expect(lemma).toBeNull();
    expect(translation).toBe('LEMMA: hablar');
  });

  it('falls back gracefully when LEMMA line is missing', () => {
    const { lemma, translation } = parseDefineResponse('TRANSLATION: to speak');
    expect(lemma).toBeNull();
    expect(translation).toBe('TRANSLATION: to speak');
  });

  it('captures a TRANSLATION that spans multiple lines instead of truncating at the first line', () => {
    const raw =
      'LEMMA: hacer\n' +
      'TRANSLATION: Bali is a famous island known for its natural beauty and rich culture.\n' +
      'It is located in Southeast Asia and is part of the Lesser Sunda Islands archipelago.';
    const { lemma, translation } = parseDefineResponse(raw);
    expect(lemma).toBe('hacer');
    expect(translation).toBe(
      'Bali is a famous island known for its natural beauty and rich culture.\n' +
      'It is located in Southeast Asia and is part of the Lesser Sunda Islands archipelago.'
    );
  });

  it('strips a trailing markdown code fence from a multi-line TRANSLATION', () => {
    const raw = '```\nLEMMA: hacer\nTRANSLATION: line one\nline two\n```';
    const { lemma, translation } = parseDefineResponse(raw);
    expect(lemma).toBe('hacer');
    expect(translation).toBe('line one\nline two');
  });
});
