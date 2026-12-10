// Builds an edit form from a field list. Every admin editor (page sections, news,
// milestones, chronicles) is generated from field specs like:
//   { key: 'link.url', label: 'Story link', type: 'url', hint: '…', wide: true }
// types: text · textarea · url · email · date · select · checkbox · rich · image · gallery · video

import { el, esc, imageSlot, gallerySlot, videoSlot, richText } from './ui.js';

const get = (obj, path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
const set = (obj, path, v) => {
  const keys = path.split('.');
  const last = keys.pop();
  const target = keys.reduce((o, k) => (o[k] ??= {}), obj);
  target[last] = v;
};

export function buildForm(fields, data, { forKey, onDirty = () => {} }) {
  const root = el('<div class="form-grid"></div>');
  const readers = [];

  for (const f of fields) {
    const v = get(data, f.key);
    const wrap = el(`<div class="f${f.wide || ['rich', 'gallery', 'textarea', 'video'].includes(f.type) ? ' f--wide' : ''}">
      <span class="f__label">${esc(f.label)}${f.required ? ' <b class="req">*</b>' : ''}</span>
    </div>`);
    let read;

    switch (f.type) {
      case 'rich': { const w = richText({ value: v || '', forKey, onChange: onDirty }); wrap.append(w.el); read = () => w.value; break; }
      case 'image': { const w = imageSlot({ value: v, forKey, label: f.label, onChange: onDirty }); wrap.append(w.el); read = () => w.value; break; }
      case 'gallery': { const w = gallerySlot({ value: v || [], forKey, onChange: onDirty }); wrap.append(w.el); read = () => w.value; break; }
      case 'video': { const w = videoSlot({ value: v, forKey, onChange: onDirty }); wrap.append(w.el); read = () => w.value; break; }
      case 'checkbox': {
        wrap.classList.add('f--check');
        wrap.innerHTML = `<label class="switch"><input type="checkbox" ${v ? 'checked' : ''}><span class="switch__track" aria-hidden="true"></span><span>${esc(f.label)}</span></label>`;
        const input = wrap.querySelector('input');
        input.addEventListener('change', onDirty);
        read = () => input.checked;
        break;
      }
      case 'select': {
        const s = el(`<select class="input">${f.options.map(([val, label]) => `<option value="${esc(val)}"${val === v ? ' selected' : ''}>${esc(label)}</option>`).join('')}</select>`);
        s.addEventListener('change', onDirty);
        wrap.append(s);
        read = () => s.value;
        break;
      }
      case 'textarea': {
        const t = el(`<textarea class="input" rows="${f.rows || 5}" maxlength="${f.max || 10000}" placeholder="${esc(f.placeholder || '')}"></textarea>`);
        t.value = v ?? '';
        t.addEventListener('input', onDirty);
        wrap.append(t);
        read = () => t.value;
        break;
      }
      default: {
        const type = { url: 'url', email: 'email', date: 'text' }[f.type] || 'text';
        const i = el(`<input class="input" type="${type}" maxlength="${f.max || 500}" placeholder="${esc(f.placeholder || '')}">`);
        i.value = v ?? '';
        i.addEventListener('input', onDirty);
        wrap.append(i);
        read = () => i.value;
      }
    }
    if (f.hint) wrap.append(el(`<span class="f__hint">${f.hint}</span>`));
    root.append(wrap);
    readers.push([f.key, read]);
  }

  return {
    el: root,
    value() {
      const out = {};
      for (const [k, read] of readers) set(out, k, read());
      return out;
    },
  };
}
