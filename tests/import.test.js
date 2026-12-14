import { describe, it, expect } from 'vitest';
import { parseLibraryJSON, parseKrashenMarkdown } from '../js/import.js';
import { exportPieceAsMarkdown } from '../js/export.js';

const makeEntry = (id) => ({
  id,
  date: '5/27/2026',
  topic: 'test',
  content: 'Texto.',
  wordCount: 1,
  config: {},
});

const makeLibrary = (entries = [makeEntry(1)]) =>
  JSON.stringify({ schema: 'krashen-library-v1', exported: '2026-05-27', entries });

describe('parseLibraryJSON', () => {
  it('returns the entries array on valid input', () => {
    const result = parseLibraryJSON(makeLibrary([makeEntry(1), makeEntry(2)]));
    expect(result).toHaveLength(2);
    expect(result[0].id).toBe(1);
  });

  it('throws on malformed JSON with a friendly message', () => {
    expect(() => parseLibraryJSON('not json {')).toThrow('File is not valid JSON');
  });

  it('throws when schema field is missing', () => {
    const bad = JSON.stringify({ exported: '2026-05-27', entries: [makeEntry(1)] });
    expect(() => parseLibraryJSON(bad)).toThrow(/schema/i);
  });

  it('throws when schema field has an unrecognised value', () => {
    const bad = JSON.stringify({ schema: 'unknown-format', entries: [makeEntry(1)] });
    expect(() => parseLibraryJSON(bad)).toThrow(/schema/i);
  });

  it('throws when entries is not an array', () => {
    const bad = JSON.stringify({ schema: 'krashen-library-v1', entries: 'oops' });
    expect(() => parseLibraryJSON(bad)).toThrow(/entries/i);
  });

  it('throws when entries is missing', () => {
    const bad = JSON.stringify({ schema: 'krashen-library-v1' });
    expect(() => parseLibraryJSON(bad)).toThrow(/entries/i);
  });

  it('returns an empty array for a valid library with no entries', () => {
    const result = parseLibraryJSON(makeLibrary([]));
    expect(result).toEqual([]);
  });

  it('throws when input is not a string', () => {
    expect(() => parseLibraryJSON(null)).toThrow();
    expect(() => parseLibraryJSON(42)).toThrow();
  });
});

describe('parseKrashenMarkdown', () => {
  const entry = {
    id: 1,
    date: '11/1/2026',
    topic: 'test content',
    content: '## Una prueba sencilla\n\nAyer, Laura tuvo una prueba.\n\nLlegó temprano.',
    wordCount: 105,
    config: { cefrLevel: 'A2', targetDialect: 'Neutral' },
  };

  it('round-trips the output of exportPieceAsMarkdown', () => {
    const parsed = parseKrashenMarkdown(exportPieceAsMarkdown(entry));
    expect(parsed).toEqual({
      meta: { topic: 'test content', cefr: 'A2', dialect: 'Neutral', wordCount: 105, date: '11/1/2026' },
      title: 'Una prueba sencilla',
      body: 'Ayer, Laura tuvo una prueba.\n\nLlegó temprano.',
    });
  });

  it('handles CRLF line endings', () => {
    const md = exportPieceAsMarkdown(entry).replace(/\n/g, '\r\n');
    const parsed = parseKrashenMarkdown(md);
    expect(parsed.title).toBe('Una prueba sencilla');
    expect(parsed.body).toBe('Ayer, Laura tuvo una prueba.\n\nLlegó temprano.');
  });

  it('returns a null title when the piece has none', () => {
    const parsed = parseKrashenMarkdown(exportPieceAsMarkdown({ ...entry, content: 'Solo texto.' }));
    expect(parsed.title).toBeNull();
    expect(parsed.body).toBe('Solo texto.');
  });

  it('returns empty strings for blank frontmatter values', () => {
    const parsed = parseKrashenMarkdown(exportPieceAsMarkdown({ ...entry, config: null }));
    expect(parsed.meta.cefr).toBe('');
    expect(parsed.meta.dialect).toBe('');
  });

  it('returns null for plain text with no frontmatter', () => {
    expect(parseKrashenMarkdown('Hola, me llamo Ana.\n\nVivo en Madrid.')).toBeNull();
  });

  it('returns null when a leading --- is a rule, not frontmatter', () => {
    expect(parseKrashenMarkdown('---\n\nHola, me llamo Ana.\n\n---\n\nAdiós.')).toBeNull();
  });

  it('returns null when the frontmatter block is never closed', () => {
    expect(parseKrashenMarkdown('---\ntopic: "x"\ncefr: A2\n\nTexto.')).toBeNull();
  });

  it('returns null for non-string input', () => {
    expect(parseKrashenMarkdown(null)).toBeNull();
  });

  describe('frontmatter values that need escaping', () => {
    const roundTripTopic = topic =>
      parseKrashenMarkdown(exportPieceAsMarkdown({ ...entry, topic }))?.meta.topic;

    it('round-trips a topic typed on several lines, flattened to one line', () => {
      expect(roundTripTopic('Rueda:\nsegunda línea\r\n  tercera')).toBe('Rueda: segunda línea tercera');
    });

    it('round-trips a topic containing double quotes', () => {
      expect(roundTripTopic('say "hi" to Ana')).toBe('say "hi" to Ana');
    });

    it('round-trips a topic containing backslashes', () => {
      expect(roundTripTopic('C:\\notas\\"uno"')).toBe('C:\\notas\\"uno"');
    });

    it('keeps the body and title intact when the topic needs escaping', () => {
      const parsed = parseKrashenMarkdown(exportPieceAsMarkdown({ ...entry, topic: 'a\n"b"' }));
      expect(parsed.title).toBe('Una prueba sencilla');
      expect(parsed.body).toBe('Ayer, Laura tuvo una prueba.\n\nLlegó temprano.');
    });

    it('still reads files saved before escaping existed (raw inner quotes)', () => {
      const legacy = '---\ntopic: "say "hi""\ncefr: A2\ndialect: Neutral\nwordCount: 3\ndate: "11/1/2026"\n---\n\n# T\n\nTexto.';
      expect(parseKrashenMarkdown(legacy).meta.topic).toBe('say "hi"');
    });
  });
});
