const STORAGE_KEY = 'ttfs-custom-chapters-v1';
const WORDS_PER_MINUTE = 220;
const MAX_FILE_BYTES = 2 * 1024 * 1024;

export function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}

function inline(text, depth = 0) {
  if (depth >= 8) return escapeHTML(text);
  const tokens = /(\x60)([^\x60]+)\1|(\*\*\*|___)(?=\S)(.+?\S|\S)\3|(\*\*|__)(?=\S)(.+?\S|\S)\5|(\*|_)(?=\S)(.+?\S|\S)\7/g;
  let html = '';
  let cursor = 0;
  for (const match of text.matchAll(tokens)) {
    html += escapeHTML(text.slice(cursor, match.index));
    if (match[1]) html += '<code>' + escapeHTML(match[2]) + '</code>';
    else if (match[3]) html += '<strong><em>' + inline(match[4], depth + 1) + '</em></strong>';
    else if (match[5]) html += '<strong>' + inline(match[6], depth + 1) + '</strong>';
    else html += '<em>' + inline(match[8], depth + 1) + '</em>';
    cursor = match.index + match[0].length;
  }
  return html + escapeHTML(text.slice(cursor));
}

const heading = /^(#{1,6})\s+(.+?)(?:[ \t]+#+)?[ \t]*$/;
const rule = /^(?:-\s*){3,}$|^(?:\*\s*){3,}$|^(?:_\s*){3,}$/;
const listItem = /^([-+*]|\d+[.)])\s+(.+)$/;

function renderBlocks(lines, depth = 0) {
  if (depth >= 8) return '<p>' + escapeHTML(lines.join(' ')) + '</p>';
  const chunks = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i].trim();
    const title = line.match(heading);
    const item = line.match(listItem);
    if (!line) {
      i += 1;
    } else if (title) {
      const level = Math.min(6, title[1].length + 1);
      chunks.push('<h' + level + '>' + inline(title[2]) + '</h' + level + '>');
      i += 1;
    } else if (rule.test(line)) {
      chunks.push('<hr>');
      i += 1;
    } else if (line.startsWith('>')) {
      const quote = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) {
        quote.push(lines[i].replace(/^\s*>\s?/, ''));
        i += 1;
      }
      chunks.push('<blockquote>' + renderBlocks(quote, depth + 1) + '</blockquote>');
    } else if (item) {
      const ordered = /^\d/.test(item[1]);
      const tag = ordered ? 'ol' : 'ul';
      const start = ordered ? Number.parseInt(item[1], 10) : 1;
      const items = [];
      while (i < lines.length) {
        const match = lines[i].trim().match(listItem);
        if (!match || /^\d/.test(match[1]) !== ordered || rule.test(lines[i].trim())) break;
        items.push('<li>' + inline(match[2]) + '</li>');
        i += 1;
      }
      chunks.push('<' + tag + (ordered && Number.isSafeInteger(start) && start !== 1 ? ' start="' + start + '"' : '') + '>' + items.join('') + '</' + tag + '>');
    } else {
      const paragraph = [line];
      i += 1;
      while (i < lines.length) {
        const next = lines[i].trim();
        if (!next || heading.test(next) || rule.test(next) || listItem.test(next) || next.startsWith('>')) break;
        paragraph.push(next);
        i += 1;
      }
      chunks.push('<p>' + inline(paragraph.join(' ')) + '</p>');
    }
  }
  return chunks.join('\n');
}

export function renderMarkdown(markdown) {
  return renderBlocks(String(markdown ?? '').replace(/\r\n?/g, '\n').split('\n'));
}

export function parseMarkdown(source, filename = 'Untitled.md') {
  let markdown = String(source).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim();
  const metadata = {};
  const frontmatter = markdown.match(/^---[ \t]*\n([\s\S]*?)\n(?:---|\.\.\.)[ \t]*(?:\n|$)/);
  if (frontmatter) {
    for (const line of frontmatter[1].split('\n')) {
      const match = line.match(/^(title|number|subtitle)\s*:\s*(.*?)\s*$/i);
      if (!match) continue;
      let value = match[2];
      if (value.startsWith('"') && value.endsWith('"')) {
        try { value = JSON.parse(value); } catch { value = value.slice(1, -1); }
      } else if (value.startsWith("'") && value.endsWith("'")) {
        value = value.slice(1, -1).replaceAll("''", "'");
      }
      metadata[match[1].toLowerCase()] = String(value).trim();
    }
    markdown = markdown.slice(frontmatter[0].length).trim();
  }
  const leadingTitle = markdown.match(/^#\s+([^\n]+)(?:\n|$)/);
  const firstHeading = markdown.match(/^#\s+([^\n]+)$/m);
  const title = metadata.title || firstHeading?.[1].replace(/\s+#+\s*$/, '').trim() ||
    filename.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim() || 'Untitled Chapter';
  if (leadingTitle && !metadata.title) markdown = markdown.slice(leadingTitle[0].length).trim();
  if (!markdown) throw new Error('This file does not contain any chapter text.');
  const wordCount = markdown.match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu)?.length ?? 0;
  return {
    title,
    number: metadata.number || '',
    subtitle: metadata.subtitle || '',
    markdown,
    wordCount,
    readingMinutes: Math.max(1, Math.ceil(wordCount / WORDS_PER_MINUTE)),
    paragraphs: markdown.split(/\n\s*\n/),
  };
}

export function loadCustomChapters() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (!Array.isArray(stored)) return [];
    return stored.filter((chapter) => chapter && /^custom-[a-z0-9-]+$/.test(chapter.id) &&
      typeof chapter.title === 'string' && typeof chapter.markdown === 'string');
  } catch {
    return [];
  }
}

function saveCustomChapters(chapters) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(chapters));
}

export function exportChapters(chapters) {
  const json = JSON.stringify(chapters, null, 2)
    .replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  const module = 'export const CHAPTERS = ' + json + ';\n\n' +
    'export function getChapterById(id) {\n  return CHAPTERS.find((chapter) => chapter.id === id) || CHAPTERS[0];\n}\n';
  const url = URL.createObjectURL(new Blob([module], { type: 'text/javascript;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'chapters.js';
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function renderImportDialog() {
  return '<dialog id="chapter-import" class="chapter-dialog" aria-labelledby="chapter-import-title">' +
    '<header><h2 id="chapter-import-title">Import chapters</h2><button type="button" class="btn btn-ghost" data-import-close>Close</button></header>' +
    '<label class="chapter-drop" for="chapter-files"><strong>Drop Markdown files here</strong><span>or choose .md, .markdown, or .txt files</span>' +
    '<input id="chapter-files" type="file" accept=".md,.markdown,.txt" multiple></label>' +
    '<p class="import-status" role="status" aria-live="polite"></p>' +
    '<ul class="import-preview" aria-label="Chapter previews"></ul>' +
    '<div class="import-actions"><button type="button" class="btn btn-primary" data-import-add disabled>ADD CHAPTER TO LIBRARY</button>' +
    '<button type="button" class="btn btn-ghost" data-import-export>EXPORT chapters.js</button></div>' +
    '<section class="import-library" aria-label="Imported chapters"></section></dialog>';
}

export function wireImportDialog(dialog, canonical, onChange) {
  const picker = dialog.querySelector('input');
  const drop = dialog.querySelector('.chapter-drop');
  const previews = dialog.querySelector('.import-preview');
  const status = dialog.querySelector('.import-status');
  const add = dialog.querySelector('[data-import-add]');
  const library = dialog.querySelector('.import-library');
  let pending = [];
  let revision = 0;

  function refreshLibrary() {
    const canonicalIds = new Set(canonical.map((chapter) => chapter.id));
    const custom = loadCustomChapters().filter((chapter) => !canonicalIds.has(chapter.id));
    library.innerHTML = custom.length ? '<h3>Browser library</h3><ul>' + custom.map((chapter) =>
      '<li><span>' + escapeHTML(chapter.title) + '</span><button type="button" class="btn btn-ghost" data-delete-chapter="' +
      escapeHTML(chapter.id) + '" aria-label="Delete ' + escapeHTML(chapter.title) + '">Delete</button></li>'
    ).join('') + '</ul>' : '';
  }

  async function previewFiles(files) {
    const currentRevision = ++revision;
    pending = [];
    add.disabled = true;
    previews.replaceChildren();
    status.textContent = 'Reading files…';
    const results = await Promise.allSettled(Array.from(files, async (file) => {
      if (!/\.(md|markdown|txt)$/i.test(file.name)) throw new Error(file.name + ' is not a Markdown or text file.');
      if (file.size > MAX_FILE_BYTES) throw new Error(file.name + ' exceeds 2 MB.');
      try { return parseMarkdown(await file.text(), file.name); }
      catch (error) { throw new Error(file.name + ' — ' + error.message); }
    }));
    if (currentRevision !== revision || !dialog.open) return;
    pending = results.filter((result) => result.status === 'fulfilled').map((result) => result.value);
    status.textContent = results.filter((result) => result.status === 'rejected').map((result) => result.reason.message).join(' ');
    previews.innerHTML = pending.map((chapter) =>
      '<li><strong>' + escapeHTML(chapter.title) + '</strong><span>' + chapter.wordCount.toLocaleString('en-US') +
      ' words · ' + chapter.readingMinutes + ' min read</span></li>'
    ).join('');
    add.disabled = !pending.length;
    add.textContent = pending.length > 1 ? 'ADD CHAPTERS TO LIBRARY' : 'ADD CHAPTER TO LIBRARY';
  }

  picker.addEventListener('change', () => { if (picker.files.length) void previewFiles(picker.files); });
  for (const event of ['dragenter', 'dragover']) {
    dialog.addEventListener(event, (e) => {
      e.preventDefault();
      drop.classList.add('is-dragging');
    });
  }
  dialog.addEventListener('dragleave', (e) => {
    if (!dialog.contains(e.relatedTarget)) drop.classList.remove('is-dragging');
  });
  dialog.addEventListener('drop', (e) => {
    e.preventDefault();
    drop.classList.remove('is-dragging');
    if (e.dataTransfer?.files.length) void previewFiles(e.dataTransfer.files);
  });
  dialog.addEventListener('close', () => {
    revision += 1;
    picker.value = '';
    pending = [];
    add.disabled = true;
    previews.replaceChildren();
    status.textContent = '';
  });

  dialog.addEventListener('click', (e) => {
    const button = e.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-import-close')) dialog.close();
    if (button.hasAttribute('data-import-export')) {
      const ids = new Set(canonical.map((chapter) => chapter.id));
      exportChapters([...canonical, ...loadCustomChapters().filter((chapter) => !ids.has(chapter.id))]);
    }
    if (button === add && pending.length) {
      const existing = loadCustomChapters();
      const added = pending.map((chapter, index) => ({
        ...chapter,
        id: 'custom-' + (globalThis.crypto?.randomUUID?.() || (Date.now().toString(36) + '-' + Math.random().toString(36).slice(2))),
        number: chapter.number || 'CHAPTER ' + String(canonical.length + existing.length + index).padStart(2, '0'),
      }));
      try {
        saveCustomChapters([...existing, ...added]);
        dialog.close();
        onChange(added[0].id);
      } catch {
        status.textContent = 'Browser storage is full or unavailable.';
      }
    }
    if (button.dataset.deleteChapter) {
      try {
        saveCustomChapters(loadCustomChapters().filter((chapter) => chapter.id !== button.dataset.deleteChapter));
        if (!onChange(null, button.dataset.deleteChapter)) {
          refreshLibrary();
          status.textContent = 'Chapter deleted.';
          dialog.querySelector('[data-import-close]').focus();
        }
      } catch {
        status.textContent = 'Browser storage is unavailable.';
      }
    }
  });

  refreshLibrary();
}
