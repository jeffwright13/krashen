import { describe, it, expect } from 'vitest';
import {
  validateConfig, parseOutputLength, parseSentenceLengthCeiling, DEFAULT_CONFIG, CEFR_LEVELS, WORD_CAPS, PROVIDERS,
  OUTPUT_LENGTH_MIN, OUTPUT_LENGTH_MAX,
} from '../js/config.js';

describe('DEFAULT_CONFIG', () => {
  it('defaults targetLanguage to Spanish', () => {
    expect(DEFAULT_CONFIG.targetLanguage).toBe('Spanish');
  });

  it('defaults provider to openai', () => {
    expect(DEFAULT_CONFIG.provider).toBe('openai');
  });

  it('defaults cefrLevel to A2', () => {
    expect(DEFAULT_CONFIG.cefrLevel).toBe('A2');
  });
});

describe('validateConfig', () => {
  const base = () => ({ ...DEFAULT_CONFIG, topic: 'a dog explores a forest' });

  it('accepts a valid config', () => {
    expect(validateConfig(base())).toEqual({ valid: true, errors: [] });
  });

  it('requires topic', () => {
    const result = validateConfig({ ...base(), topic: '' });
    expect(result.valid).toBe(false);
    expect(result.errors.some(e => /topic/i.test(e))).toBe(true);
  });

  it('rejects whitespace-only topic', () => {
    const result = validateConfig({ ...base(), topic: '   ' });
    expect(result.valid).toBe(false);
  });

  it('rejects invalid CEFR level', () => {
    const result = validateConfig({ ...base(), cefrLevel: 'X1' });
    expect(result.valid).toBe(false);
    expect(result.errors.some(e => /cefr/i.test(e))).toBe(true);
  });

  it('accepts all valid CEFR levels', () => {
    for (const level of CEFR_LEVELS) {
      expect(validateConfig({ ...base(), cefrLevel: level }).valid).toBe(true);
    }
  });

  it('rejects invalid word cap', () => {
    const result = validateConfig({ ...base(), wordCap: 999 });
    expect(result.valid).toBe(false);
    expect(result.errors.some(e => /word cap/i.test(e))).toBe(true);
  });

  it('accepts all valid word caps', () => {
    for (const cap of WORD_CAPS) {
      expect(validateConfig({ ...base(), wordCap: cap }).valid).toBe(true);
    }
  });

  it('requires non-empty targetLanguage', () => {
    const result = validateConfig({ ...base(), targetLanguage: '' });
    expect(result.valid).toBe(false);
    expect(result.errors.some(e => /language/i.test(e))).toBe(true);
  });

  it('rejects invalid provider', () => {
    const result = validateConfig({ ...base(), provider: 'mistral' });
    expect(result.valid).toBe(false);
    expect(result.errors.some(e => /provider/i.test(e))).toBe(true);
  });

  it('accepts all valid providers', () => {
    for (const provider of PROVIDERS) {
      expect(validateConfig({ ...base(), provider }).valid).toBe(true);
    }
  });

  it('collects multiple errors at once', () => {
    const result = validateConfig({ ...base(), topic: '', cefrLevel: 'Z9', provider: 'bad' });
    expect(result.errors.length).toBeGreaterThanOrEqual(3);
  });

  it('accepts null sentenceLengthCeiling', () => {
    expect(validateConfig({ ...base(), sentenceLengthCeiling: null }).valid).toBe(true);
  });

  it('rejects negative sentenceLengthCeiling', () => {
    const result = validateConfig({ ...base(), sentenceLengthCeiling: -5 });
    expect(result.valid).toBe(false);
  });
});

describe('parseOutputLength', () => {
  it('parses plain digits', () => {
    expect(parseOutputLength('700')).toBe(700);
  });

  it('ignores surrounding whitespace', () => {
    expect(parseOutputLength('  1500 ')).toBe(1500);
  });

  it.each([
    ['1,500'], ['1.500'], ['12abc'], ['abc'], ['-5'], ['+700'], ['7.5'], ['1 500'], [''], ['   '],
  ])('returns NaN for %j (not plain digits)', raw => {
    expect(parseOutputLength(raw)).toBeNaN();
  });

  it('returns NaN for non-string input', () => {
    expect(parseOutputLength(undefined)).toBeNaN();
  });
});

describe('parseSentenceLengthCeiling', () => {
  it.each(['', '   '])('leaves a blank field unset (%j)', raw => {
    expect(parseSentenceLengthCeiling(raw)).toBeNull();
  });

  it('parses digits with surrounding whitespace', () => {
    expect(parseSentenceLengthCeiling(' 15 ')).toBe(15);
  });

  it.each(['12abc', 'abc', '1,5', '7.5', '1e1', '+7', '-5', '1 2', undefined])('rejects %j', raw => {
    expect(parseSentenceLengthCeiling(raw)).toBeNaN();
  });
});

describe('validateConfig — sentence length ceiling', () => {
  const validate = sentenceLengthCeiling =>
    validateConfig({ ...DEFAULT_CONFIG, topic: 'a walk', sentenceLengthCeiling });

  it.each([null, undefined, 1, 15, 100])('accepts %s', value => {
    expect(validate(value).valid).toBe(true);
  });

  it.each([0, -1, 7.5, NaN, Infinity, '15', 101, 1000])('rejects %s with the allowed range', value => {
    expect(validate(value).errors).toEqual([
      'sentence length ceiling must be a whole number from 1 to 100 (digits only)',
    ]);
  });
});

describe('validateConfig — output length', () => {
  const base = () => ({ ...DEFAULT_CONFIG, topic: 'a dog explores a forest' });
  const lengthErrors = outputLength =>
    validateConfig({ ...base(), outputLength }).errors.filter(e => /length must be/i.test(e));

  it('uses a 50–3000 range', () => {
    expect([OUTPUT_LENGTH_MIN, OUTPUT_LENGTH_MAX]).toEqual([50, 3000]);
  });

  it.each([50, 700, 3000])('accepts %i', n => {
    expect(lengthErrors(n)).toEqual([]);
  });

  it.each([49, 3001, 0, -5, NaN, 7.5])('rejects %s', n => {
    expect(lengthErrors(n)).toHaveLength(1);
  });

  it('explains the allowed range in the message', () => {
    expect(lengthErrors(NaN)[0]).toBe('length must be a whole number from 50 to 3000 (digits only)');
  });
});
