import { escapeHtml, renderBodyBlocks, splitTitleBody } from './markdown.js';

export function applyFontSizeClass(size) {
  const el = document.getElementById('content-display');
  ['small', 'medium', 'large'].forEach(s => el.classList.toggle(`font-${s}`, s === size));
}

export function selectContentDisplay() {
  const el    = document.getElementById('content-display');
  const range = document.createRange();
  range.selectNodeContents(el);
  const sel = window.getSelection();
  sel.removeAllRanges();
  sel.addRange(range);
}

// Keeps a fixed-position popup fully on-screen: if its bottom edge would run
// past the viewport, shifts top up just enough to clear it (never above margin).
export function clampPopupTop(top, height, viewportHeight, margin = 8) {
  if (top + height <= viewportHeight - margin) return top;
  return Math.max(margin, viewportHeight - height - margin);
}

export function triggerDownload(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url  = URL.createObjectURL(blob);
  const a    = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function showToast(message, durationMs = 2000) {
  let toast = document.getElementById('krashen-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'krashen-toast';
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add('toast-visible');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove('toast-visible'), durationMs);
}

export function toggleLoading(visible) {
  const btn       = document.getElementById('generate-btn');
  const indicator = document.getElementById('loading-indicator');
  btn.disabled    = visible;
  btn.setAttribute('aria-busy', String(visible));
  indicator.hidden = !visible;
  if (visible) {
    document.getElementById('error-display').hidden   = true;
    document.getElementById('content-metadata').hidden = true;
    document.getElementById('truncated-notice').hidden = true;
  }
}

export function renderError(message) {
  toggleLoading(false);
  document.getElementById('error-message').textContent = message;
  document.getElementById('error-display').hidden = false;
}

export function extractContextSentence(paragraph, term) {
  if (!paragraph) return '';
  const sentences = paragraph.split(/(?<=[.!?¡])\s+/);
  const hit = sentences.find(s => s.toLowerCase().includes(term.toLowerCase()));
  if (hit) return hit.trim().replace(/\t|\n/g, ' ');
  return paragraph.slice(0, 120).replace(/\t|\n/g, ' ').trim();
}

export function renderContent(text, { cefrLevel, wordCount, topic, date, truncated = false }) {
  toggleLoading(false);
  document.getElementById('error-display').hidden = true;

  const { title, body } = splitTitleBody(text);

  const titleHtml = title ? `<h1 class="content-title">${escapeHtml(title)}</h1>` : '';
  const display   = document.getElementById('content-display');
  display.innerHTML = titleHtml + renderBodyBlocks(body).join('');

  document.getElementById('meta-cefr').textContent  = cefrLevel;
  document.getElementById('meta-words').textContent = `~${wordCount} words`;
  document.getElementById('meta-topic').textContent = topic;
  document.getElementById('meta-date').textContent  = date;
  document.getElementById('content-metadata').hidden = false;
  document.getElementById('truncated-notice').hidden = !truncated;
}
