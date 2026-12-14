// Lightweight-markdown rendering shared by the reader (js/display.js) and the
// self-contained HTML export (js/export.js). Pure string functions with no DOM access,
// so both paths render a piece identically and the rules are unit-testable in one place.
// See docs/DECISIONS.md 2026-12-14 and sf-audit/COMPARISON.md D-058.

// Safe for text between tags only: quotes are not escaped, so never use the result
// inside an attribute value.
export function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function inlineMarkdown(text) {
  return escapeHtml(text)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>');
}

// Safety net for dialogue that a model wrote with a leading hyphen ("- Hola —dijo Ana.")
// instead of the target language's own punctuation. The prompt asks for the proper form;
// this only stops such a block rendering as a bulleted list (sf-audit D-029). A hyphen
// block is treated as dialogue when:
//   - it is a single line (a one-item bullet list in generated prose is never intended,
//     and models often put each turn in its own block);
//   - any line has a dialogue tag: a dash glued to a letter (" —dijo", " –dijo", " -dijo"),
//     which a spaced annotation ("Madrid — la capital") or a number ("-5") is not; or
//   - any line opens with ¿ or ¡, which in a story almost always starts a spoken turn.
// Quote marks are not a signal: a list of quoted sayings is still a list.
const DIALOGUE_TAG    = /\s[—–-]\p{L}/u;
const OPENS_UTTERANCE = /^[¿¡]/;

function looksLikeDialogue(items) {
  return items.length === 1
      || items.some(item => DIALOGUE_TAG.test(item) || OPENS_UTTERANCE.test(item));
}

// Renders one blank-line-separated block as a heading, rule, list or paragraph.
export function renderBlock(block) {
  const trimmed = block.trim();
  if (!trimmed) return '';

  if (trimmed.startsWith('#### ')) return `<h4>${inlineMarkdown(trimmed.slice(5).trim())}</h4>`;
  if (trimmed.startsWith('### '))  return `<h3>${inlineMarkdown(trimmed.slice(4).trim())}</h3>`;
  if (trimmed.startsWith('## '))   return `<h2>${inlineMarkdown(trimmed.slice(3).trim())}</h2>`;
  // A level-1 heading in the body is a chapter or section heading; the piece title is
  // already the page's <h1>, so it renders one level down (sf-audit D-027).
  if (trimmed.startsWith('# '))    return `<h2>${inlineMarkdown(trimmed.slice(2).trim())}</h2>`;

  if (/^[-*_]{3,}$/.test(trimmed)) return '<hr>';

  const lines = block.split('\n').filter(l => l.trim());
  if (lines.length > 0 && lines.every(l => /^-\s/.test(l.trim()))) {
    const items = lines.map(l => l.trim().slice(2).trim());
    if (looksLikeDialogue(items)) {
      // One paragraph per speaker turn, keeping the hyphen as the model wrote it.
      return lines.map(l => `<p>${inlineMarkdown(l.trim())}</p>`).join('');
    }
  }
  if (lines.length > 0 && lines.every(l => /^[-*+]\s/.test(l.trim()))) {
    const items = lines.map(l => `<li>${inlineMarkdown(l.trim().slice(2).trim())}</li>`).join('');
    return `<ul>${items}</ul>`;
  }
  if (lines.length > 0 && lines.every(l => /^\d+\.\s/.test(l.trim()))) {
    const items = lines.map(l => `<li>${inlineMarkdown(l.trim().replace(/^\d+\.\s+/, ''))}</li>`).join('');
    return `<ol>${items}</ol>`;
  }

  return `<p>${inlineMarkdown(block.replace(/\n/g, ' ').trim())}</p>`;
}

// Renders a whole body as an array of block HTML strings; callers choose the separator.
export function renderBodyBlocks(body) {
  return body
    .split(/\n{2,}/)
    .filter(b => b.trim())
    .map(renderBlock);
}

// The LLM is told to open with a "## Title" line. Splits it off, normalizing line endings.
export function splitTitleBody(content) {
  const normalized   = (content ?? '').replace(/\r\n|\r/g, '\n');
  const firstNewline = normalized.indexOf('\n');
  const firstLine    = firstNewline === -1 ? normalized : normalized.slice(0, firstNewline);
  if (firstLine.startsWith('## ')) {
    return {
      title: firstLine.slice(3).trim(),
      body:  firstNewline === -1 ? '' : normalized.slice(firstNewline + 1).replace(/^\n+/, ''),
    };
  }
  return { title: null, body: normalized };
}
