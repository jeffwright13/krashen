// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import {
  escapeHtml,
  inlineMarkdown,
  renderBlock,
  renderBodyBlocks,
  splitTitleBody,
} from '../js/markdown.js';
import { renderContent } from '../js/display.js';
import { exportPieceAsHTML } from '../js/export.js';

describe('escapeHtml', () => {
  it('escapes &, < and >', () => {
    expect(escapeHtml('a & b <i>c</i>')).toBe('a &amp; b &lt;i&gt;c&lt;/i&gt;');
  });

  it('escapes & first, so existing entities are not double-decoded', () => {
    expect(escapeHtml('&lt;')).toBe('&amp;lt;');
  });
});

describe('inlineMarkdown', () => {
  it('renders **bold** and *italic*', () => {
    expect(inlineMarkdown('un **perro** y un *gato*'))
      .toBe('un <strong>perro</strong> y un <em>gato</em>');
  });

  it('escapes HTML before adding tags', () => {
    expect(inlineMarkdown('**<b>x</b>**')).toBe('<strong>&lt;b&gt;x&lt;/b&gt;</strong>');
  });

  it('leaves _underscores_ literal', () => {
    expect(inlineMarkdown('_hola_')).toBe('_hola_');
  });
});

describe('renderBlock', () => {
  it('returns an empty string for a blank block', () => {
    expect(renderBlock('   \n  ')).toBe('');
  });

  it('renders ##, ### and #### headings', () => {
    expect(renderBlock('## Uno')).toBe('<h2>Uno</h2>');
    expect(renderBlock('### Dos')).toBe('<h3>Dos</h3>');
    expect(renderBlock('#### Tres')).toBe('<h4>Tres</h4>');
  });

  // D-027: the title is the page's <h1>, so a level-1 heading in the body becomes <h2>.
  it('renders a # heading in the body as <h2>', () => {
    expect(renderBlock('# Capítulo 2')).toBe('<h2>Capítulo 2</h2>');
  });

  it('renders inline markdown and escapes HTML in a # heading', () => {
    expect(renderBlock('# El *perro* & <gato>')).toBe('<h2>El <em>perro</em> &amp; &lt;gato&gt;</h2>');
  });

  it('leaves # without a following space as paragraph text', () => {
    expect(renderBlock('#hashtag')).toBe('<p>#hashtag</p>');
    expect(renderBlock('#1 en ventas')).toBe('<p>#1 en ventas</p>');
  });

  it('leaves ##### (level 5+) as paragraph text, as before', () => {
    expect(renderBlock('##### Cinco')).toBe('<p>##### Cinco</p>');
  });

  it('renders inline markdown inside headings', () => {
    expect(renderBlock('## El *perro*')).toBe('<h2>El <em>perro</em></h2>');
  });

  it('renders a thematic break as <hr>', () => {
    expect(renderBlock('---')).toBe('<hr>');
    expect(renderBlock('***')).toBe('<hr>');
    expect(renderBlock('___')).toBe('<hr>');
  });

  it('renders a block of -, * or + lines as <ul>', () => {
    expect(renderBlock('- leche\n* pan\n+ huevos'))
      .toBe('<ul><li>leche</li><li>pan</li><li>huevos</li></ul>');
  });

  // D-029: hyphen-led dialogue must not render as a bulleted list.
  describe('hyphen-led dialogue (safety net)', () => {
    it('renders lines with a dialogue tag as paragraphs, keeping the hyphen', () => {
      expect(renderBlock('- Hola —dijo Ana.\n- ¿Qué pasa? —preguntó Luis.'))
        .toBe('<p>- Hola —dijo Ana.</p><p>- ¿Qué pasa? —preguntó Luis.</p>');
    });

    it('treats the block as dialogue if any line has a dialogue tag', () => {
      expect(renderBlock('- Hola —dijo Ana.\n- Hola, Ana.'))
        .toBe('<p>- Hola —dijo Ana.</p><p>- Hola, Ana.</p>');
    });

    it('recognizes a hyphen dialogue tag (-dijo) as well as — and –', () => {
      expect(renderBlock('- Hola -dijo Ana.\n- Hola.')).toBe('<p>- Hola -dijo Ana.</p><p>- Hola.</p>');
      expect(renderBlock('- Hola –dijo Ana.\n- Hola.')).toBe('<p>- Hola –dijo Ana.</p><p>- Hola.</p>');
    });

    it('treats a block as dialogue if any line opens with ¿ or ¡', () => {
      expect(renderBlock('- ¿Vienes al parque?\n- Sí, vamos.'))
        .toBe('<p>- ¿Vienes al parque?</p><p>- Sí, vamos.</p>');
      expect(renderBlock('- ¡Cuidado!\n- Gracias.')).toBe('<p>- ¡Cuidado!</p><p>- Gracias.</p>');
    });

    it('renders any single hyphen line as a paragraph, so one-turn-per-block dialogue is consistent', () => {
      expect(renderBlock('- Sí, vamos.')).toBe('<p>- Sí, vamos.</p>');
      expect(renderBodyBlocks('- ¿Vienes?\n\n- Sí, vamos.\n\n- Bueno.'))
        .toEqual(['<p>- ¿Vienes?</p>', '<p>- Sí, vamos.</p>', '<p>- Bueno.</p>']);
    });

    it('renders a single hyphen-led question as a paragraph, not a one-item list', () => {
      expect(renderBlock('- ¿Qué?')).toBe('<p>- ¿Qué?</p>');
    });

    it('still applies inline markdown and escaping', () => {
      expect(renderBlock('- **Hola** <tú> —dijo Ana.'))
        .toBe('<p>- <strong>Hola</strong> &lt;tú&gt; —dijo Ana.</p>');
    });

    it('keeps an ordinary list as a list', () => {
      expect(renderBlock('- leche\n- pan')).toBe('<ul><li>leche</li><li>pan</li></ul>');
    });

    it('keeps a list using a spaced dash ( — ) as a list', () => {
      expect(renderBlock('- Madrid — la capital\n- Lima — otra capital'))
        .toBe('<ul><li>Madrid — la capital</li><li>Lima — otra capital</li></ul>');
    });

    it('keeps a list of quoted sayings as a list', () => {
      expect(renderBlock('- «Más vale tarde que nunca».\n- «Quien busca, encuentra».'))
        .toBe('<ul><li>«Más vale tarde que nunca».</li><li>«Quien busca, encuentra».</li></ul>');
    });

    it('does not treat a hyphenated number or word as a dialogue tag', () => {
      expect(renderBlock('- de 3 -5 grados\n- pan'))
        .toBe('<ul><li>de 3 -5 grados</li><li>pan</li></ul>');
      expect(renderBlock('- franco-español\n- pan'))
        .toBe('<ul><li>franco-español</li><li>pan</li></ul>');
    });
  });

  it('renders a block of numbered lines as <ol>', () => {
    expect(renderBlock('1. uno\n2. dos')).toBe('<ol><li>uno</li><li>dos</li></ol>');
  });

  it('joins a multi-line paragraph into one <p>', () => {
    expect(renderBlock('El perro\ncorrió.')).toBe('<p>El perro corrió.</p>');
  });

  it('escapes HTML in a paragraph', () => {
    expect(renderBlock('<script>x</script>')).toBe('<p>&lt;script&gt;x&lt;/script&gt;</p>');
  });
});

describe('renderBodyBlocks', () => {
  it('splits on blank lines and renders each block', () => {
    expect(renderBodyBlocks('## Parte\n\nEl perro.\n\n\n- a\n- b'))
      .toEqual(['<h2>Parte</h2>', '<p>El perro.</p>', '<ul><li>a</li><li>b</li></ul>']);
  });

  it('drops whitespace-only blocks', () => {
    expect(renderBodyBlocks('\n\n   \n\nHola.\n\n')).toEqual(['<p>Hola.</p>']);
  });

  it('returns an empty array for an empty body', () => {
    expect(renderBodyBlocks('')).toEqual([]);
  });
});

describe('splitTitleBody', () => {
  it('splits a leading ## Title line from the body', () => {
    expect(splitTitleBody('## El bosque\n\nEl perro corrió.'))
      .toEqual({ title: 'El bosque', body: 'El perro corrió.' });
  });

  it('returns a null title when the first line is not ## ', () => {
    expect(splitTitleBody('El perro corrió.\n\nFin.'))
      .toEqual({ title: null, body: 'El perro corrió.\n\nFin.' });
  });

  it('does not treat ### as a title', () => {
    expect(splitTitleBody('### Sub\n\nTexto.').title).toBeNull();
  });

  it('normalizes CRLF and CR line endings', () => {
    expect(splitTitleBody('## T\r\n\r\nUno.\rDos.'))
      .toEqual({ title: 'T', body: 'Uno.\nDos.' });
  });

  it('handles a title with no body', () => {
    expect(splitTitleBody('## Solo')).toEqual({ title: 'Solo', body: '' });
  });

  it('treats null or undefined content as empty', () => {
    expect(splitTitleBody(undefined)).toEqual({ title: null, body: '' });
    expect(splitTitleBody(null)).toEqual({ title: null, body: '' });
  });
});

// The reader and the .html export must render a piece's body identically. They now
// share one renderer; this guards against either path growing its own variant again.
describe('reader and HTML export parity', () => {
  const CONTENT = [
    '## El mercado',
    '',
    'Ana fue al **mercado** con su *abuela*.',
    '',
    '### Lista',
    '',
    '- leche',
    '- pan',
    '',
    '1. primero',
    '2. segundo',
    '',
    '---',
    '',
    '# Capítulo dos',
    '',
    '#### Fin & <despedida>',
    '',
    'Una línea\npartida en dos.',
  ].join('\n');

  beforeEach(() => {
    document.body.innerHTML = `
      <div id="loading-indicator" hidden></div>
      <button id="generate-btn"></button>
      <div id="error-display" hidden><p id="error-message"></p></div>
      <div id="content-metadata" hidden>
        <span id="meta-cefr"></span><span id="meta-words"></span>
        <span id="meta-topic"></span><span id="meta-date"></span>
      </div>
      <p id="truncated-notice" hidden></p>
      <div id="content-display"></div>`;
  });

  function bodyElements(root) {
    return [...root.children]
      .filter(el => el.tagName !== 'H1')
      .map(el => el.outerHTML);
  }

  it('produces the same body elements in the reader and the export', () => {
    renderContent(CONTENT, { cefrLevel: 'A2', wordCount: 20, topic: 't', date: 'd' });
    const reader = bodyElements(document.getElementById('content-display'));

    const exported = new DOMParser().parseFromString(
      exportPieceAsHTML({ content: CONTENT, config: { cefrLevel: 'A2' } }),
      'text/html',
    );
    const exportRoot = exported.querySelector('h1').parentElement;
    const exportBody = bodyElements(exportRoot)
      .filter(html => !html.startsWith('<div class="meta"'));

    expect(reader.length).toBe(8);
    expect(exportBody).toEqual(reader);
  });

  it('gives both the same title', () => {
    renderContent(CONTENT, { cefrLevel: 'A2', wordCount: 20, topic: 't', date: 'd' });
    const readerTitle = document.querySelector('#content-display h1').textContent;
    const exported = new DOMParser().parseFromString(
      exportPieceAsHTML({ content: CONTENT, config: {} }), 'text/html');
    expect(exported.querySelector('body h1').textContent).toBe(readerTitle);
  });
});
