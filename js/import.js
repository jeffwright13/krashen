const SUPPORTED_SCHEMAS = new Set(['krashen-library-v1']);

export function parseLibraryJSON(text) {
  if (typeof text !== 'string') throw new Error('Input must be a string');
  let obj;
  try { obj = JSON.parse(text); } catch { throw new Error('File is not valid JSON'); }
  if (!obj.schema || !SUPPORTED_SCHEMAS.has(obj.schema)) {
    throw new Error(`Unrecognised or missing schema field: "${obj.schema}"`);
  }
  if (!Array.isArray(obj.entries)) {
    throw new Error('entries must be an array');
  }
  return obj.entries;
}

const PROFILE_SCHEMAS = new Set(['krashen-profile-v1']);

export function parseProfileBundle(text) {
  if (typeof text !== 'string') throw new Error('Input must be a string');
  let obj;
  try { obj = JSON.parse(text); } catch { throw new Error('File is not valid JSON'); }
  if (!obj.schema || !PROFILE_SCHEMAS.has(obj.schema)) {
    throw new Error(`Unrecognised profile export format: "${obj.schema}"`);
  }
  if (!obj.profile || typeof obj.profile.name !== 'string' || !obj.profile.name.trim()) {
    throw new Error('Missing or invalid profile data');
  }
  if (!obj.vocab || typeof obj.vocab !== 'object' || Array.isArray(obj.vocab)) {
    throw new Error('Missing or invalid vocab data');
  }
  return { profile: obj.profile, vocab: obj.vocab };
}

const FRONTMATTER_DELIMITER = '---';
const FRONTMATTER_LINE      = /^(\w+):\s?(.*)$/;

// Reverses quoteValue() in js/export.js: strips the outer quotes and unescapes \" and \\.
// Files saved before escaping existed have raw inner quotes and no backslash escapes,
// so they read back unchanged.
function unquote(value) {
  if (!(value.length >= 2 && value.startsWith('"') && value.endsWith('"'))) return value;
  return value.slice(1, -1).replace(/\\([\\"])/g, '$1');
}

// Inverse of exportPieceAsMarkdown. Returns null for anything that isn't a single
// Krashen piece (no leading frontmatter block), so callers can fall back to plain text.
export function parseKrashenMarkdown(text) {
  if (typeof text !== 'string') return null;
  const lines = text.replace(/\r\n|\r/g, '\n').split('\n');
  if (lines[0].trim() !== FRONTMATTER_DELIMITER) return null;

  const closeIndex = lines.indexOf(FRONTMATTER_DELIMITER, 1);
  if (closeIndex === -1) return null;

  const fields = {};
  for (const line of lines.slice(1, closeIndex)) {
    const match = FRONTMATTER_LINE.exec(line);
    if (!match) return null;
    fields[match[1]] = unquote(match[2].trim());
  }
  if (Object.keys(fields).length === 0) return null;

  const rest = lines.slice(closeIndex + 1).join('\n').replace(/^\n+/, '');
  let title = null;
  let body  = rest;
  if (rest.startsWith('# ')) {
    const firstNewline = rest.indexOf('\n');
    title = (firstNewline === -1 ? rest : rest.slice(0, firstNewline)).slice(2).trim();
    body  = firstNewline === -1 ? '' : rest.slice(firstNewline + 1).replace(/^\n+/, '');
  }

  return {
    meta: {
      topic:     fields.topic ?? '',
      cefr:      fields.cefr ?? '',
      dialect:   fields.dialect ?? '',
      wordCount: Number(fields.wordCount) || 0,
      date:      fields.date ?? '',
    },
    title,
    body: body.trimEnd(),
  };
}
