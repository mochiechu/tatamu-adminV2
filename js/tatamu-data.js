// Dipakai situs publik DAN admin: ambil data dari Supabase + ubah tulisan artikel jadi HTML.
(function () {
  const c = window.TATAMU_CONFIG || {};
  const siap = !!(c.url && c.anonKey);

  // Ambil data publik (hanya baca); callers surface failures instead of showing stale content.
  window.tatamuFetch = async function (path) {
    if (!siap) throw new Error('Supabase belum dikonfigurasi.');
    const r = await fetch(c.url.replace(/\/$/, '') + '/rest/v1/' + path, {
      headers: { apikey: c.anonKey, Authorization: 'Bearer ' + c.anonKey },
    });
    if (!r.ok) throw new Error('Permintaan data Supabase gagal (' + r.status + ').');
    return r.json();
  };

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const inline = s => esc(s)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*]+)\*(?!\*)/g, '$1<em>$2</em>');
  window.tatamuEsc = esc;

  const FONT_FAMILIES = ['Young Serif', 'Hanken Grotesk', 'Georgia', 'Arial', 'Times New Roman', 'Verdana', 'Courier New'];
  const SAFE_TAGS = new Set(['P', 'DIV', 'BR', 'STRONG', 'B', 'EM', 'I', 'U', 'S', 'DEL', 'SUB', 'SUP', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'BLOCKQUOTE', 'UL', 'OL', 'LI', 'A', 'SPAN', 'FONT', 'HR', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TH', 'TD', 'IMG']);
  const DROP_TAGS = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'SVG', 'MATH']);

  function copySafeStyle(source, target) {
    const family = source.style.fontFamily.replace(/["']/g, '').trim();
    const primaryFamily = family.split(',')[0].trim();
    if (FONT_FAMILIES.includes(primaryFamily)) target.style.fontFamily = primaryFamily;
    const size = source.style.fontSize;
    if (/^(8|9|1[0-9]|[2-6][0-9]|7[0-2])px$/.test(size)) target.style.fontSize = size;
    ['color', 'backgroundColor'].forEach(property => {
      const value = source.style[property];
      if (/^#[0-9a-f]{3,8}$/i.test(value) || /^rgba?\(\s*[\d.,%\s]+\)$/i.test(value)) target.style[property] = value;
    });
    if (['left', 'center', 'right', 'justify'].includes(source.style.textAlign)) {
      target.style.textAlign = source.style.textAlign;
    }
  }

  window.tatamuSanitizeArticleHtml = function (html) {
    const template = document.createElement('template');
    template.innerHTML = String(html || '');
    function clean(node) {
      if (node.nodeType === Node.TEXT_NODE) return document.createTextNode(node.nodeValue);
      if (node.nodeType !== Node.ELEMENT_NODE) return document.createDocumentFragment();
      if (DROP_TAGS.has(node.tagName)) return document.createDocumentFragment();
      const tag = node.tagName === 'FONT' ? 'SPAN' : node.tagName;
      if (!SAFE_TAGS.has(node.tagName)) {
        const fragment = document.createDocumentFragment();
        [...node.childNodes].forEach(child => fragment.appendChild(clean(child)));
        return fragment;
      }
      const result = document.createElement(tag.toLowerCase());
      copySafeStyle(node, result);
      if (node.tagName === 'HR') {
        result.style.border = '0';
        result.style.borderTop = '1px solid #d4c8b8';
        result.style.margin = '20px 0';
      }
      if (node.tagName === 'TABLE') {
        result.style.width = '100%';
        result.style.borderCollapse = 'collapse';
        result.style.margin = '16px 0';
      }
      if (node.tagName === 'TH' || node.tagName === 'TD') {
        result.style.border = '1px solid #d4c8b8';
        result.style.padding = '8px';
        if (node.tagName === 'TH') result.style.textAlign = 'left';
        ['colspan', 'rowspan'].forEach(attribute => {
          const value = node.getAttribute(attribute) || '';
          if (/^[1-9]\d?$/.test(value) && Number(value) <= 20) result.setAttribute(attribute, value);
        });
      }
      if (node.tagName === 'IMG') {
        const src = node.getAttribute('src') || '';
        if (!/^(https?:\/\/|\/(?!\/)|\.{1,2}\/)/i.test(src)) return document.createDocumentFragment();
        result.setAttribute('src', src);
        result.setAttribute('alt', node.getAttribute('alt') || '');
        const title = node.getAttribute('title');
        if (title) result.setAttribute('title', title);
        ['width', 'height'].forEach(attribute => {
          const value = node.getAttribute(attribute) || '';
          if (/^[1-9]\d{0,3}$/.test(value) && Number(value) <= 4000) result.setAttribute(attribute, value);
          const styleValue = node.style[attribute];
          if (/^(?:[1-9]\d{0,3}px|(?:100|[1-9]?\d)%|auto)$/i.test(styleValue)) result.style[attribute] = styleValue;
        });
        result.style.maxWidth = '100%';
        if (!result.style.height) result.style.height = 'auto';
      }
      if (node.tagName === 'FONT') {
        const family = (node.getAttribute('face') || '').replace(/["']/g, '').trim();
        const color = node.getAttribute('color') || '';
        const size = { 1: '10px', 2: '13px', 3: '16px', 4: '18px', 5: '24px', 6: '32px', 7: '48px' }[node.getAttribute('size')];
        if (FONT_FAMILIES.includes(family)) result.style.fontFamily = family;
        if (/^#[0-9a-f]{3,8}$/i.test(color)) result.style.color = color;
        if (size) result.style.fontSize = size;
      }
      if (node.tagName === 'A') {
        const href = node.getAttribute('href') || '';
        if (/^(https?:|mailto:|\/|#|\.\/|\.\.\/)/i.test(href)) result.setAttribute('href', href);
      }
      if (node.tagName === 'UL') result.className = 'post-list';
      if (node.tagName === 'BLOCKQUOTE') result.className = 'post-note';
      [...node.childNodes].forEach(child => result.appendChild(clean(child)));
      return result;
    }
    const safe = document.createDocumentFragment();
    [...template.content.childNodes].forEach(child => safe.appendChild(clean(child)));
    const output = document.createElement('div');
    output.appendChild(safe);
    return output.innerHTML;
  };

  window.tatamuPostEditorHtml = function (text) {
    const blocks = String(text || '').replace(/\r/g, '').split(/\n{2,}/).map(block => block.trim()).filter(Boolean);
    return blocks.map(block => {
      const lines = block.split('\n');
      if (lines[0].startsWith('## ')) return '<h3>' + inline(lines[0].slice(3)) + '</h3>' + (lines.slice(1).length ? '<p>' + inline(lines.slice(1).join(' ')) + '</p>' : '');
      if (lines.every(line => /^-\s+/.test(line))) return '<ul>' + lines.map(line => '<li>' + inline(line.replace(/^-\s+/, '')) + '</li>').join('') + '</ul>';
      if (lines[0].startsWith('> ')) return '<blockquote class="post-note">' + inline(lines.map(line => line.replace(/^>\s?/, '')).join(' ')) + '</blockquote>';
      return '<p>' + inline(lines.join(' ')) + '</p>';
    }).join('');
  };

  window.tatamuRenderPost = function (p) {
    const content = String(p.isi || '');
    const body = content.trim().startsWith('<')
      ? window.tatamuSanitizeArticleHtml(content)
      : window.tatamuPostEditorHtml(content);
    const menit = p.menit_baca ? ' · ' + esc(p.menit_baca) + ' menit baca' : '';
    return '<article class="post"><span class="kicker">' + esc(p.kategori || 'Blog') + menit + '</span><h2>' + esc(p.judul) + '</h2>' + body + '</article>';
  };
})();
