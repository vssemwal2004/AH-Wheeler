// Admin UI building blocks: toasts, dialogs, the image/video picker (upload or choose
// from the library), image slots and galleries, and the rich-text editor with an
// HTML source mode.

import { upload, assetUrl } from './api.js';

export const store = { state: null };

export const esc = (s = '') => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const bytes = (n = 0) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
export const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
export const when = (iso) => (iso ? new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '');

// ── Toasts ──
export function toast(message, type = 'ok') {
  let host = document.querySelector('.toasts');
  if (!host) { host = el('<div class="toasts" role="status" aria-live="polite"></div>'); document.body.append(host); }
  const t = el(`<div class="toast toast--${type}">${esc(message)}</div>`);
  host.append(t);
  setTimeout(() => { t.classList.add('is-out'); setTimeout(() => t.remove(), 400); }, type === 'error' ? 6000 : 3200);
}

// ── Dialogs ──
export function modal({ title, body, wide = false, actions = '' }) {
  const d = el(`<dialog class="modal${wide ? ' modal--wide' : ''}">
    <header class="modal__head"><h2>${esc(title)}</h2><button type="button" class="icon-btn" data-close aria-label="Close">×</button></header>
    <div class="modal__body"></div>
    ${actions ? `<footer class="modal__foot">${actions}</footer>` : ''}
  </dialog>`);
  const content = d.querySelector('.modal__body');
  if (typeof body === 'string') content.innerHTML = body; else content.append(body);
  document.body.append(d);
  d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
  d.addEventListener('close', () => d.remove());
  d.showModal();
  return d;
}

export function confirmBox(message, { ok = 'Delete', danger = true } = {}) {
  return new Promise((resolve) => {
    const d = modal({
      title: 'Please confirm', body: `<p>${esc(message)}</p>`,
      actions: `<button type="button" class="btn btn--ghost" data-close>Cancel</button><button type="button" class="btn ${danger ? 'btn--danger' : 'btn--primary'}" data-ok>${esc(ok)}</button>`,
    });
    let answer = false;
    d.querySelector('[data-ok]').addEventListener('click', () => { answer = true; d.close(); });
    d.addEventListener('close', () => resolve(answer));
  });
}

export function prompt(title, { label = '', value = '', placeholder = '' } = {}) {
  return new Promise((resolve) => {
    const d = modal({
      title,
      body: `<label class="f"><span class="f__label">${esc(label)}</span><input class="input" value="${esc(value)}" placeholder="${esc(placeholder)}"></label>`,
      actions: '<button type="button" class="btn btn--ghost" data-close>Cancel</button><button type="button" class="btn btn--primary" data-ok>Insert</button>',
    });
    const input = d.querySelector('input');
    input.focus();
    let answer = null;
    const ok = () => { answer = input.value.trim(); d.close(); };
    d.querySelector('[data-ok]').addEventListener('click', ok);
    input.addEventListener('keydown', (e) => e.key === 'Enter' && (e.preventDefault(), ok()));
    d.addEventListener('close', () => resolve(answer));
  });
}

// ── Picker: upload a new file or choose one from the library ──
export function pickMedia({ forKey, kind = 'image' }) {
  const s = store.state;
  const limits = s.effectiveLimits[forKey];
  const maxMB = kind === 'video' ? s.settings.videoMaxMB : limits.maxMB;
  const accept = kind === 'video' ? 'video/mp4,video/webm,video/quicktime' : 'image/jpeg,image/png,image/webp,image/avif,image/gif';
  const lib = s.media.filter((m) => m.kind === kind && m.url);

  return new Promise((resolve) => {
    let picked = null;
    const body = el(`<div class="picker">
      <label class="drop" data-drop>
        <input type="file" accept="${accept}" data-file>
        <span class="drop__big">Drop ${kind === 'video' ? 'a video' : 'an image'} here, or <u>browse</u></span>
        <span class="drop__rule">${kind === 'video'
          ? `MP4, WebM or MOV · up to ${maxMB} MB`
          : `JPG, PNG or WebP · up to ${maxMB} MB · saved as WebP, ${limits.maxWidth}px wide, about ${limits.targetKB} KB`}</span>
        <span class="progress" hidden><i data-bar></i></span>
        <span class="drop__msg" data-msg></span>
      </label>
      <div class="picker__lib">
        <div class="picker__head"><h3>Or choose from the library</h3><input class="input input--sm" type="search" placeholder="Search by name…" data-q></div>
        <div class="lib-grid" data-grid>${lib.length ? lib.map((m) => `
          <button type="button" class="lib-item" data-id="${m.id}" data-name="${esc((m.name + ' ' + (m.alt || '')).toLowerCase())}">
            ${m.kind === 'video' ? `<video src="${esc(assetUrl(m.url))}" preload="metadata" muted></video>` : `<img src="${esc(assetUrl(m.url))}" alt="" loading="lazy">`}
            <span>${esc(m.name)}</span><small>${bytes(m.bytes)}</small>
          </button>`).join('') : '<p class="muted">Nothing uploaded yet.</p>'}</div>
      </div>
    </div>`);
    const d = modal({ title: kind === 'video' ? 'Add a video' : 'Add an image', body, wide: true });
    const msg = body.querySelector('[data-msg]');
    const bar = body.querySelector('[data-bar]');

    async function send(file) {
      if (!file) return;
      const isVideo = file.type.startsWith('video/');
      if ((kind === 'video') !== isVideo) { msg.textContent = `Please choose ${kind === 'video' ? 'a video' : 'an image'} file.`; return; }
      if (file.size > maxMB * 1048576) { msg.textContent = `${file.name} is ${bytes(file.size)}; the limit here is ${maxMB} MB.`; msg.className = 'drop__msg is-error'; return; }
      msg.className = 'drop__msg';
      msg.textContent = `Uploading ${file.name}…`;
      bar.parentElement.hidden = false;
      try {
        const m = await upload(file, forKey, (p) => { bar.style.width = `${Math.round(p * 100)}%`; if (p === 1 && !isVideo) msg.textContent = 'Compressing…'; });
        s.media.unshift(m);
        toast(isVideo ? `Video uploaded (${bytes(m.bytes)})` : `Saved: ${bytes(m.originalBytes)} → ${bytes(m.bytes)}, ${m.width}×${m.height}`);
        picked = m;
        d.close();
      } catch (err) {
        msg.textContent = err.message;
        msg.className = 'drop__msg is-error';
        bar.parentElement.hidden = true;
      }
    }
    body.querySelector('[data-file]').addEventListener('change', (e) => send(e.target.files[0]));
    const drop = body.querySelector('[data-drop]');
    ['dragenter', 'dragover'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add('is-over'); }));
    ['dragleave', 'drop'].forEach((t) => drop.addEventListener(t, () => drop.classList.remove('is-over')));
    drop.addEventListener('drop', (e) => { e.preventDefault(); send(e.dataTransfer.files[0]); });
    body.querySelector('[data-grid]').addEventListener('click', (e) => {
      const b = e.target.closest('[data-id]');
      if (!b) return;
      picked = s.media.find((m) => m.id === b.dataset.id);
      d.close();
    });
    body.querySelector('[data-q]').addEventListener('input', (e) => {
      const q = e.target.value.trim().toLowerCase();
      body.querySelectorAll('.lib-item').forEach((b) => { b.hidden = q && !b.dataset.name.includes(q); });
    });
    d.addEventListener('close', () => resolve(picked));
  });
}

const fromMedia = (m, prev = {}) => ({ src: m.url, mediaId: m.id, caption: prev.caption || '', alt: m.alt || prev.alt || '', ...(prev.fit ? { fit: prev.fit } : {}) });

// ── One image with caption + alt ──
export function imageSlot({ value, forKey, label = 'Image', onChange = () => {} }) {
  let img = value ? { ...value } : null;
  const root = el('<div class="slot"></div>');
  const render = () => {
    root.innerHTML = img?.src ? `
      <div class="slot__thumb"><img src="${esc(assetUrl(img.src))}" alt=""></div>
      <div class="slot__meta">
        <label class="f"><span class="f__label">Caption</span><input class="input input--sm" data-k="caption" value="${esc(img.caption)}" maxlength="300"></label>
        <label class="f"><span class="f__label">Alt text (describes the image for screen readers)</span><input class="input input--sm" data-k="alt" value="${esc(img.alt)}" maxlength="300"></label>
        <div class="slot__actions"><button type="button" class="btn btn--sm" data-replace>Replace</button><button type="button" class="btn btn--sm btn--ghost" data-remove>Remove</button></div>
      </div>` : `
      <button type="button" class="slot__empty" data-replace><span>+</span>Add ${esc(label.toLowerCase())}</button>`;
  };
  render();
  root.addEventListener('input', (e) => { if (e.target.dataset.k) { img[e.target.dataset.k] = e.target.value; onChange(); } });
  root.addEventListener('click', async (e) => {
    if (e.target.closest('[data-remove]')) { img = null; render(); onChange(); }
    if (e.target.closest('[data-replace]')) {
      const m = await pickMedia({ forKey });
      if (m) { img = fromMedia(m, img || {}); render(); onChange(); }
    }
  });
  return { el: root, get value() { return img; } };
}

// ── Several images, re-orderable, capped at the section's limit ──
export function gallerySlot({ value = [], forKey, onChange = () => {} }) {
  let list = value.map((v) => ({ ...v }));
  const max = () => store.state.effectiveLimits[forKey].maxCount;
  const root = el('<div class="gallery-slot"></div>');
  const render = () => {
    root.innerHTML = `
      <div class="gallery-slot__grid">${list.map((img, i) => `
        <div class="gitem" data-i="${i}">
          <div class="gitem__thumb"><img src="${esc(assetUrl(img.src))}" alt=""><span class="gitem__no">${i + 1}</span></div>
          <input class="input input--sm" data-k="caption" placeholder="Caption" value="${esc(img.caption)}" maxlength="300">
          <input class="input input--sm" data-k="alt" placeholder="Alt text" value="${esc(img.alt)}" maxlength="300">
          <div class="gitem__tools">
            <button type="button" class="icon-btn" data-move="-1" ${i === 0 ? 'disabled' : ''} aria-label="Move earlier">←</button>
            <button type="button" class="icon-btn" data-move="1" ${i === list.length - 1 ? 'disabled' : ''} aria-label="Move later">→</button>
            <button type="button" class="icon-btn icon-btn--danger" data-del aria-label="Remove">×</button>
          </div>
        </div>`).join('')}
        ${list.length < max() ? '<button type="button" class="slot__empty slot__empty--tile" data-add><span>+</span>Add image</button>' : ''}
      </div>
      <p class="hint">${list.length} of ${max()} images allowed in this section${list.length >= max() ? ' · limit reached (change it in Settings)' : ''}</p>`;
  };
  render();
  root.addEventListener('input', (e) => {
    const i = e.target.closest('[data-i]')?.dataset.i;
    if (i != null && e.target.dataset.k) { list[i][e.target.dataset.k] = e.target.value; onChange(); }
  });
  root.addEventListener('click', async (e) => {
    const i = Number(e.target.closest('[data-i]')?.dataset.i);
    if (e.target.closest('[data-del]')) { list.splice(i, 1); render(); onChange(); }
    const mv = e.target.closest('[data-move]');
    if (mv) { const j = i + Number(mv.dataset.move); [list[i], list[j]] = [list[j], list[i]]; render(); onChange(); }
    if (e.target.closest('[data-add]')) {
      const m = await pickMedia({ forKey });
      if (m) { list.push(fromMedia(m)); render(); onChange(); }
    }
  });
  return { el: root, get value() { return list; } };
}

// ── Video: upload, or a YouTube / Vimeo link ──
export function videoSlot({ value, forKey, onChange = () => {} }) {
  let v = value ? { ...value } : null;
  const root = el('<div class="video-slot"></div>');
  const render = () => {
    const mode = v?.mediaId ? 'upload' : v?.embed !== undefined ? 'link' : 'none';
    root.innerHTML = `
      <div class="seg" role="radiogroup">
        ${[['none', 'No video'], ['upload', 'Upload a file'], ['link', 'YouTube / Vimeo link']].map(([k, l]) => `<label><input type="radio" name="vmode-${forKey}" value="${k}" ${mode === k ? 'checked' : ''}> ${l}</label>`).join('')}
      </div>
      ${mode === 'upload' ? `<div class="video-slot__file"><video src="${esc(assetUrl(v.src))}" controls preload="metadata"></video><button type="button" class="btn btn--sm" data-pick>Replace video</button></div>` : ''}
      ${mode === 'link' ? `<input class="input" type="url" data-embed placeholder="https://www.youtube.com/watch?v=…" value="${esc(v.embed)}">` : ''}`;
  };
  render();
  root.addEventListener('change', async (e) => {
    if (e.target.type !== 'radio') return;
    if (e.target.value === 'none') v = null;
    if (e.target.value === 'link') v = { embed: '' };
    if (e.target.value === 'upload') {
      const m = await pickMedia({ forKey, kind: 'video' });
      v = m ? { mediaId: m.id, src: m.url } : v;
    }
    render(); onChange();
  });
  root.addEventListener('input', (e) => { if (e.target.dataset.embed !== undefined) { v.embed = e.target.value; onChange(); } });
  root.addEventListener('click', async (e) => {
    if (!e.target.closest('[data-pick]')) return;
    const m = await pickMedia({ forKey, kind: 'video' });
    if (m) { v = { mediaId: m.id, src: m.url }; render(); onChange(); }
  });
  return { el: root, get value() { return v?.embed === '' ? null : v; } };
}

// ── Rich text with toolbar, plus raw HTML mode ──
const TOOLS = [
  ['formatBlock:h2', 'H2', 'Heading'], ['formatBlock:h3', 'H3', 'Sub-heading'], ['formatBlock:p', '¶', 'Paragraph'],
  ['bold', '<b>B</b>', 'Bold'], ['italic', '<i>I</i>', 'Italic'], ['underline', '<u>U</u>', 'Underline'],
  ['insertUnorderedList', '•', 'Bullet list'], ['insertOrderedList', '1.', 'Numbered list'], ['formatBlock:blockquote', '❝', 'Quote'],
  ['link', '🔗', 'Link'], ['unlink', '⛓̸', 'Remove link'], ['image', '🖼', 'Insert image'], ['embed', '▶', 'Embed a YouTube / Vimeo video'],
  ['removeFormat', '⌫', 'Clear formatting'],
];

export function richText({ value = '', forKey, onChange = () => {} }) {
  const root = el(`<div class="rte">
    <div class="rte__bar" role="toolbar">
      ${TOOLS.map(([cmd, icon, label]) => `<button type="button" data-cmd="${cmd}" title="${label}" aria-label="${label}">${icon}</button>`).join('')}
      <button type="button" class="rte__mode" data-mode aria-pressed="false">&lt;/&gt; HTML</button>
    </div>
    <div class="rte__area prose-admin" contenteditable="true"></div>
    <textarea class="rte__src" spellcheck="false" hidden></textarea>
  </div>`);
  const area = root.querySelector('.rte__area');
  const src = root.querySelector('.rte__src');
  area.innerHTML = value;
  let html = false;

  const exec = (cmd, arg) => { area.focus(); document.execCommand(cmd, false, arg); onChange(); };
  root.querySelector('.rte__bar').addEventListener('mousedown', (e) => e.target.closest('[data-cmd]') && e.preventDefault()); // keep the selection
  root.querySelector('.rte__bar').addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.mode !== undefined) {
      html = !html;
      if (html) src.value = area.innerHTML; else area.innerHTML = src.value;
      area.hidden = html; src.hidden = !html;
      b.setAttribute('aria-pressed', String(html));
      root.querySelectorAll('[data-cmd]').forEach((x) => { x.disabled = html; });
      return;
    }
    const [cmd, arg] = b.dataset.cmd.split(':');
    const sel = document.getSelection();
    const range = sel.rangeCount ? sel.getRangeAt(0) : null;
    const restore = () => { if (range) { sel.removeAllRanges(); sel.addRange(range); } };
    if (cmd === 'link') {
      const url = await prompt('Add a link', { label: 'Web address', placeholder: 'https://' });
      restore();
      if (url) {
        exec('createLink', url);
        area.querySelectorAll(`a[href="${CSS.escape(url)}"]`).forEach((a) => { if (!a.href.startsWith(location.origin)) { a.target = '_blank'; a.rel = 'noopener'; } });
      }
    } else if (cmd === 'image') {
      const m = await pickMedia({ forKey });
      restore();
      if (m) exec('insertHTML', `<figure><img src="${esc(assetUrl(m.url))}" alt="${esc(m.alt || '')}"><figcaption>${esc(m.alt || '')}</figcaption></figure><p></p>`);
    } else if (cmd === 'embed') {
      const url = await prompt('Embed a video', { label: 'YouTube or Vimeo link', placeholder: 'https://www.youtube.com/watch?v=…' });
      restore();
      const embed = url && toEmbed(url);
      if (embed) exec('insertHTML', `<iframe src="${esc(embed)}" title="Video" allowfullscreen></iframe><p></p>`);
      else if (url) toast('Only YouTube and Vimeo links can be embedded.', 'error');
    } else exec(cmd, arg ? `<${arg}>` : undefined);
  });
  area.addEventListener('input', onChange);
  src.addEventListener('input', onChange);
  area.addEventListener('paste', (e) => { // paste as plain text, keeping line breaks as paragraphs
    e.preventDefault();
    const text = e.clipboardData.getData('text/plain');
    document.execCommand('insertHTML', false, text.split(/\n{2,}/).map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join(''));
  });
  return { el: root, get value() { return html ? src.value : area.innerHTML; } };
}

function toEmbed(link) {
  try {
    const u = new URL(link);
    const host = u.hostname.replace(/^www\./, '');
    if (host === 'youtu.be') return `https://www.youtube-nocookie.com/embed/${u.pathname.slice(1)}`;
    if (host.endsWith('youtube.com')) { const id = u.searchParams.get('v') || u.pathname.split('/').pop(); return id ? `https://www.youtube-nocookie.com/embed/${id}` : ''; }
    if (host === 'vimeo.com') return `https://player.vimeo.com/video/${u.pathname.split('/').filter(Boolean)[0]}`;
  } catch { /* not a URL */ }
  return '';
}
