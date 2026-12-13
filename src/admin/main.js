// A.H. Wheeler master admin.
// Sign-in → sidebar shell → hash-routed views. Everything editable on the site is here:
// every page section (text + images), news, milestones, chronicles, visitor
// submissions, the media library, and upload limits per section.

import './admin.css';
import { api, assetUrl, siteUrl } from './api.js';
import { STATIC } from '../lib/content.js';
import { PAGES, SECTIONS, COLLECTIONS, NEWS_TYPES, CHRONICLE_KINDS, CHAPTER_THEMES, HARD_MAX_MB } from '../../shared/schema.js';
import { store, esc, bytes, el, when, toast, confirmBox, pickMedia } from './ui.js';
import { buildForm } from './form.js';

const app = document.getElementById('app');
let me = null;
let dirty = false;
let lastHash = location.hash;
const markDirty = () => { dirty = true; };

// ═════════ Boot / auth ═════════
async function start() {
  if (STATIC) return staticNotice();
  try {
    me = await api('/auth/me');
    if (!me.signedIn) throw new Error('signed out');
    await refresh();
    shell();
    route();
  } catch {
    login();
  }
}
const refresh = async () => { store.state = await api('/admin/state'); };

// GitHub Pages build: no server, so there is nothing to sign in to.
function staticNotice() {
  app.innerHTML = `
  <main class="login">
    <div class="login__card">
      <span class="login__emblem" aria-hidden="true">AHW</span>
      <h1>A.H. Wheeler</h1>
      <p class="login__sub">Master admin</p>
      <p class="alert">The admin needs the A.H. Wheeler content server, which this static preview does not run. Open the admin on the site deployed with Node (npm run build &amp;&amp; npm start).</p>
      <a class="login__back" href="${siteUrl()}">← Back to the website</a>
    </div>
  </main>`;
}

function login(message = '') {
  me = null;
  app.innerHTML = `
  <main class="login">
    <form class="login__card" novalidate>
      <span class="login__emblem" aria-hidden="true">AHW</span>
      <h1>A.H. Wheeler</h1>
      <p class="login__sub">Master admin</p>
      ${message ? `<p class="alert">${esc(message)}</p>` : ''}
      <label class="f"><span class="f__label">Email</span><input class="input" name="email" type="email" autocomplete="username" required></label>
      <label class="f"><span class="f__label">Password</span><input class="input" name="password" type="password" autocomplete="current-password" required></label>
      <p class="alert" data-err hidden></p>
      <button class="btn btn--primary btn--block" type="submit">Sign in</button>
      <a class="login__back" href="${siteUrl()}">← Back to the website</a>
    </form>
  </main>`;
  const form = app.querySelector('form');
  form.email.focus();
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = form.querySelector('[data-err]');
    const btn = form.querySelector('button');
    btn.disabled = true;
    try {
      me = await api('/auth/login', { method: 'POST', body: { email: form.email.value, password: form.password.value } });
      await refresh();
      shell();
      route();
    } catch (ex) {
      err.textContent = ex.message;
      err.hidden = false;
      btn.disabled = false;
    }
  });
}
window.addEventListener('ahw:signed-out', () => login('Your session has ended. Please sign in again.'));

// ═════════ Shell ═════════
const NAV = [
  ['#/', 'Dashboard', '◧'],
  ['pages', 'Pages & sections', '❏'],
  ['#/news', 'News', '✎'],
  ['#/chapters', 'History chapters', '❖'],
  ['#/milestones', 'Milestones', '◷'],
  ['#/chronicles', 'Chronicles', '▤'],
  ['#/submissions', 'Submissions', '✉'],
  ['#/media', 'Media library', '▣'],
  ['#/settings', 'Settings', '⚙'],
];

function shell() {
  const s = store.state;
  const fresh = s.submissions.filter((x) => x.status === 'new').length;
  app.innerHTML = `
  <div class="shell">
    <aside class="side">
      <a class="side__brand" href="#/"><span class="side__emblem">AHW</span><span><b>A.H. Wheeler</b><small>Master admin</small></span></a>
      <nav class="side__nav" aria-label="Admin">
        ${NAV.map(([href, label, icon]) => href === 'pages'
          ? `<p class="side__group">${icon} ${label}</p>${PAGES.map((p) => `<a href="#/pages/${p.id}" class="side__sub" data-nav="#/pages/${p.id}">${esc(p.label)}</a>`).join('')}`
          : `<a href="${href}" data-nav="${href}"><span class="side__icon">${icon}</span>${label}${href === '#/submissions' && fresh ? `<b class="badge">${fresh}</b>` : ''}</a>`).join('')}
      </nav>
      <div class="side__foot">
        <a href="${siteUrl()}" target="_blank" rel="noopener">View website ↗</a>
        <button type="button" data-logout>Sign out</button>
        <small>${esc(me.email)}</small>
      </div>
    </aside>
    <div class="main"><div class="view" data-view></div></div>
  </div>`;
  app.querySelector('[data-logout]').addEventListener('click', async () => {
    if (dirty && !(await confirmBox('You have unsaved changes. Sign out anyway?', { ok: 'Sign out' }))) return;
    await api('/auth/logout', { method: 'POST' });
    dirty = false;
    login();
  });
}

const view = () => app.querySelector('[data-view]');
function setActiveNav(hash) {
  app.querySelectorAll('[data-nav]').forEach((a) => {
    const on = a.dataset.nav === '#/' ? hash === '#/' || hash === '' : hash.startsWith(a.dataset.nav);
    a.classList.toggle('is-active', on);
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
}

// ═════════ Router ═════════
window.addEventListener('hashchange', async () => {
  if (!me) return;
  if (dirty && !(await confirmBox('You have unsaved changes on this page. Leave without saving?', { ok: 'Leave' }))) {
    history.replaceState(null, '', lastHash);
    return;
  }
  route();
});
window.addEventListener('beforeunload', (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 's') { const b = view()?.querySelector('[data-save]'); if (b) { e.preventDefault(); b.click(); } }
});

function route() {
  dirty = false;
  lastHash = location.hash || '#/';
  const [, a = '', b = ''] = lastHash.split('/');
  setActiveNav(lastHash);
  window.scrollTo(0, 0);
  // a fresh container per view, so listeners never pile up across navigations
  const old = view();
  const v = old.cloneNode(false);
  old.replaceWith(v);
  if (a === 'pages') return pageEditor(v, b);
  if (['news', 'chapters', 'milestones', 'chronicles'].includes(a)) return b ? itemEditor(v, a, b) : collectionList(v, a);
  if (a === 'submissions') return b ? submissionView(v, b) : submissionList(v);
  if (a === 'media') return mediaView(v);
  if (a === 'settings') return settingsView(v);
  return dashboard(v);
}

const head = (title, sub = '', actions = '') => `
  <header class="vhead"><div><h1>${esc(title)}</h1>${sub ? `<p>${sub}</p>` : ''}</div><div class="vhead__actions">${actions}</div></header>`;

async function save(btn, fn) {
  btn.disabled = true;
  const label = btn.textContent;
  btn.textContent = 'Saving…';
  try {
    const out = await fn();
    dirty = false;
    toast('Saved');
    return out;
  } catch (err) {
    toast(err.message, 'error');
    throw err;
  } finally {
    btn.disabled = false;
    btn.textContent = label;
  }
}

// ═════════ Dashboard ═════════
function dashboard(v) {
  const s = store.state;
  const stored = s.media.reduce((n, m) => n + m.bytes, 0);
  const original = s.media.reduce((n, m) => n + (m.originalBytes || m.bytes), 0);
  const pub = (list) => list.filter((x) => x.published).length;
  const fresh = s.submissions.filter((x) => x.status === 'new');
  const card = (href, n, label, sub) => `<a class="stat" href="${href}"><b>${n}</b><span>${label}</span><small>${sub}</small></a>`;
  v.innerHTML = `
    ${head(`Welcome back`, 'Everything on the A.H. Wheeler website is edited from here.', `<a class="btn btn--ghost" href="${siteUrl()}" target="_blank" rel="noopener">View website ↗</a>`)}
    <div class="stats">
      ${card('#/pages/home', Object.keys(SECTIONS).length, 'Page sections', `${PAGES.length} pages`)}
      ${card('#/news', s.news.length, 'News stories', `${pub(s.news)} published`)}
      ${card('#/chapters', s.chapters.length, 'History chapters', `${pub(s.chapters)} published`)}
      ${card('#/milestones', s.milestones.length, 'Milestones', `${pub(s.milestones)} published`)}
      ${card('#/chronicles', s.chronicles.length, 'Archive items', `${pub(s.chronicles)} published`)}
      ${card('#/submissions', fresh.length, 'New submissions', `${s.submissions.length} in total`)}
      ${card('#/media', s.media.length, 'Files stored', `${bytes(stored)} on the server${original > stored ? ` · saved ${bytes(original - stored)} by compression` : ''}`)}
    </div>
    <div class="cols">
      <section class="panel">
        <h2>Quick actions</h2>
        <div class="quick">
          <a class="btn btn--primary" href="#/news/new">+ Add a news story</a>
          <a class="btn" href="#/chapters/new">+ Add a history chapter</a>
          <a class="btn" href="#/milestones/new">+ Add a milestone</a>
          <a class="btn" href="#/chronicles/new">+ Add to the archive</a>
          <a class="btn btn--ghost" href="#/pages/home">Edit the home page</a>
        </div>
        <h2 class="mt">Pages</h2>
        <ul class="plain">${PAGES.map((p) => `<li><a href="#/pages/${p.id}">${esc(p.label)}</a> <small class="muted">${p.sections.length} section${p.sections.length > 1 ? 's' : ''}</small></li>`).join('')}</ul>
      </section>
      <section class="panel">
        <h2>Latest submissions</h2>
        ${s.submissions.length ? `<ul class="rows">${s.submissions.slice(0, 6).map((x) => `
          <li><a href="#/submissions/${x.id}"><b>${esc(x.title)}</b><small>${esc(x.anonymous ? 'Anonymous' : x.name)} · ${when(x.createdAt)}</small></a><span class="pill pill--${x.status}">${x.status}</span></li>`).join('')}</ul>`
          : '<p class="muted">No stories submitted yet. They arrive from the Share Your Story page.</p>'}
      </section>
    </div>`;
}

// ═════════ Pages & sections ═════════
const FIELD_TYPE = { html: 'rich', textarea: 'textarea', url: 'url', email: 'email', text: 'text' };

function limitLine(key) {
  const l = store.state.effectiveLimits[key];
  return `Images: up to ${l.maxMB} MB each, saved as WebP about ${l.maxWidth}px wide and ~${l.targetKB} KB · <a href="#/settings">change</a>`;
}

function pageEditor(v, pageId) {
  const p = PAGES.find((x) => x.id === pageId) || PAGES[1];
  const s = store.state;
  v.innerHTML = head(p.label, p.note || 'Each section saves on its own.', p.path ? `<a class="btn btn--ghost" href="${siteUrl(p.path === 'index.html' ? '' : p.path)}" target="_blank" rel="noopener">View page ↗</a>` : '');
  for (const sec of p.sections) {
    const content = s.content[sec.id];
    const fields = [
      ...(sec.fields || []).map((f) => ({ key: `fields.${f.key}`, label: f.label, type: FIELD_TYPE[f.type], rows: f.type === 'textarea' ? 4 : undefined, wide: f.type === 'textarea' })),
      ...(sec.images || []).map((i) => ({ key: `images.${i.key}`, label: i.label, type: i.gallery ? 'gallery' : 'image' })),
    ];
    const card = el(`<section class="panel section-card" id="sec-${sec.id}">
      <header class="section-card__head">
        <div><h2>${esc(sec.label)}</h2>${sec.note ? `<p class="muted">${esc(sec.note)}</p>` : ''}${sec.images ? `<p class="hint">${limitLine(sec.id)}</p>` : ''}</div>
        <button type="button" class="btn btn--primary" data-save>Save section</button>
      </header>
    </section>`);
    const form = buildForm(fields, content, { forKey: sec.id, onDirty: markDirty });
    card.append(form.el);
    card.querySelector('[data-save]').addEventListener('click', (e) => save(e.currentTarget, async () => {
      const val = form.value();
      s.content[sec.id] = await api(`/admin/content/${sec.id}`, { method: 'PUT', body: val });
    }));
    v.append(card);
  }
}

// ═════════ News · Milestones · Chronicles ═════════
const COLL = {
  news: {
    title: 'News', one: 'story', sub: 'Media coverage, interviews and press releases. Each one links to its original source.',
    columns: (n) => [`<b>${esc(n.title)}</b><small>${esc(NEWS_TYPES[n.type]?.label || '')}${n.publication ? ` · ${esc(n.publication)}` : ''}</small>`, esc(n.date || '—')],
    heads: ['Story', 'Date'],
    blank: () => ({ type: 'coverage', title: '', publication: '', date: new Date().toISOString().slice(0, 10), summary: '', link: { url: '', label: '' }, body: '', cover: null, gallery: [], video: null, published: false, featured: false }),
    view: (n) => (n.body || n.gallery?.length || n.video ? siteUrl(`story.html?s=${encodeURIComponent(n.slug)}`) : siteUrl('news.html')),
    fields: [
      { key: 'type', label: 'Type', type: 'select', options: Object.entries(NEWS_TYPES).map(([k, t]) => [k, t.label]) },
      { key: 'date', label: 'Date', placeholder: '2026-03-15', hint: 'YYYY-MM-DD, YYYY-MM or just the year' },
      { key: 'title', label: 'Headline', required: true, wide: true, max: 200 },
      { key: 'publication', label: 'Publication / platform', placeholder: 'e.g. The Hindu, NDTV, A.H. Wheeler' },
      { key: 'summary', label: 'One-line summary', type: 'textarea', rows: 3, max: 600 },
      { key: 'link.url', label: 'Link to the original story', type: 'url', placeholder: 'https://…', hint: 'Opens in a new tab on the website.' },
      { key: 'link.label', label: 'Link text', placeholder: 'Click to read', hint: 'What the button says, e.g. “Click to read”, “Watch the interview”. Empty uses the default for the type.' },
      { key: 'cover', label: 'Cover image', type: 'image' },
      { key: 'body', label: 'Story text (optional): headings, links, images, video embeds, or raw HTML with “</> HTML”', type: 'rich' },
      { key: 'video', label: 'Video', type: 'video' },
      { key: 'gallery', label: 'Photo gallery', type: 'gallery' },
      { key: 'published', label: 'Published: visible on the website', type: 'checkbox' },
      { key: 'featured', label: 'Feature at the top of the News page', type: 'checkbox' },
    ],
  },
  chapters: {
    title: 'History chapters', one: 'chapter', ordered: true,
    sub: 'Add new chapters to the history here. The three original chapters (Origins, The Banerjee Family, In Service of the Nation) stay as they are and are still edited under Pages › Home › History & Legacy and Pages › History & Legacy page. Chapters added here follow them, in this order, as extra faces of the turning cube on the home page and extra sections of the History & Legacy page. The “four generations” face always comes last.',
    columns: (c) => [`<b>${esc(c.label)}</b><small>${esc(CHAPTER_THEMES[c.theme] || '')} · ${c.images.length} photo${c.images.length === 1 ? '' : 's'}</small>`, esc(c.title)],
    heads: ['Chapter', 'Heading'],
    blank: () => ({ label: '', title: '', quote: '', summary: '', body: '', theme: 'paper', images: [], published: true }),
    view: () => siteUrl('history.html'),
    fields: [
      { key: 'label', label: 'Short label (chapter tab and rail on the home page)', required: true, max: 60, placeholder: 'e.g. Publishing & culture' },
      { key: 'theme', label: 'Look on the home page', type: 'select', options: Object.entries(CHAPTER_THEMES) },
      { key: 'title', label: 'Heading (also used in the History page index)', required: true, wide: true, max: 200 },
      { key: 'quote', label: 'Quotation (optional, shown large)', type: 'textarea', rows: 2, max: 400 },
      { key: 'summary', label: 'Home page text (blank line = new paragraph). Keep it short: it sits on one face of the cube.', type: 'textarea', rows: 6, max: 2000 },
      { key: 'images', label: 'Photographs (the first one or two appear on the home page; all of them on the History page)', type: 'gallery' },
      { key: 'body', label: 'Full text for the History & Legacy page', type: 'rich' },
      { key: 'published', label: 'Published', type: 'checkbox' },
    ],
  },
  milestones: {
    title: 'Milestones', one: 'milestone', sub: 'Shown on the home page train and the Timeline page, in this order.', ordered: true,
    columns: (m) => [`<b>${esc(m.year)}</b>`, `${esc(m.title)}${m.summary ? '' : ' <small class="warn">no description</small>'}`],
    heads: ['Year', 'Milestone'],
    blank: () => ({ year: '', title: '', summary: '', body: '', image: null, gallery: [], published: true }),
    view: (m) => siteUrl(`timeline.html#${m.id}`),
    fields: [
      { key: 'year', label: 'Year', required: true, max: 12 },
      { key: 'title', label: 'Title', required: true, max: 200 },
      { key: 'summary', label: 'Short description (home page card)', type: 'textarea', rows: 3, max: 600 },
      { key: 'image', label: 'Main image', type: 'image' },
      { key: 'body', label: 'Full story (Timeline page)', type: 'rich' },
      { key: 'gallery', label: 'More images / documents', type: 'gallery' },
      { key: 'published', label: 'Published', type: 'checkbox' },
    ],
  },
  chronicles: {
    title: 'Chronicles', one: 'archive item', sub: 'Photographs, videos, testimonies and letters for the Chronicles page.', ordered: true,
    columns: (c) => [`<b>${esc(c.title)}</b><small>${esc(CHRONICLE_KINDS[c.kind])}${c.author ? ` · ${esc(c.author)}` : ''}${c.fromSubmission ? ' · from a submission' : ''}</small>`, c.featured ? '★ Featured' : ''],
    heads: ['Item', ''],
    blank: () => ({ kind: 'photo', title: '', date: '', text: '', author: '', relation: '', media: [], video: null, published: true, featured: false }),
    view: (c) => siteUrl(`chronicles.html?kind=${c.kind}`),
    fields: [
      { key: 'kind', label: 'Type', type: 'select', options: Object.entries(CHRONICLE_KINDS) },
      { key: 'date', label: 'Date or period', placeholder: 'e.g. 1938, or the 1960s', max: 40 },
      { key: 'title', label: 'Title', required: true, wide: true, max: 200 },
      { key: 'author', label: 'Contributor', max: 120 },
      { key: 'relation', label: 'Relationship to A.H. Wheeler', placeholder: 'Reader, employee, family…', max: 120 },
      { key: 'media', label: 'Images / scans', type: 'gallery' },
      { key: 'video', label: 'Video', type: 'video' },
      { key: 'text', label: 'Text: the testimony, letter transcript or description', type: 'rich' },
      { key: 'published', label: 'Published', type: 'checkbox' },
      { key: 'featured', label: 'Feature this item on the Chronicles overview', type: 'checkbox' },
    ],
  },
};

function collectionList(v, kind) {
  const c = COLL[kind];
  const list = store.state[kind];
  v.innerHTML = `
    ${head(c.title, c.sub, `<a class="btn btn--primary" href="#/${kind}/new">+ New ${c.one}</a>`)}
    <div class="panel">
      <div class="list-tools">
        <input class="input input--sm" type="search" placeholder="Search…" data-q>
        <div class="seg seg--tabs" data-status>
          <label><input type="radio" name="st" value="" checked> All (${list.length})</label>
          <label><input type="radio" name="st" value="pub"> Published (${list.filter((x) => x.published).length})</label>
          <label><input type="radio" name="st" value="draft"> Drafts (${list.filter((x) => !x.published).length})</label>
        </div>
      </div>
      ${list.length ? `<table class="table">
        <thead><tr>${c.ordered ? '<th class="w-order">Order</th>' : ''}${c.heads.map((h) => `<th>${h}</th>`).join('')}<th>Status</th><th></th></tr></thead>
        <tbody>${list.map((x, i) => `
          <tr data-id="${x.id}" data-pub="${x.published ? 'pub' : 'draft'}" data-q="${esc(JSON.stringify([x.title, x.year, x.publication, x.author]).toLowerCase())}">
            ${c.ordered ? `<td class="w-order"><button class="icon-btn" data-move="-1" ${i === 0 ? 'disabled' : ''} aria-label="Move up">↑</button><button class="icon-btn" data-move="1" ${i === list.length - 1 ? 'disabled' : ''} aria-label="Move down">↓</button></td>` : ''}
            ${c.columns(x).map((col) => `<td><a class="cell-link" href="#/${kind}/${x.id}">${col}</a></td>`).join('')}
            <td><span class="pill pill--${x.published ? 'approved' : 'draft'}">${x.published ? 'Published' : 'Draft'}</span></td>
            <td class="t-right"><a class="btn btn--sm" href="#/${kind}/${x.id}">Edit</a></td>
          </tr>`).join('')}</tbody>
      </table>` : `<div class="empty-admin"><p>No ${c.one}s yet.</p><a class="btn btn--primary" href="#/${kind}/new">+ Add the first ${c.one}</a></div>`}
    </div>`;

  const filter = () => {
    const q = v.querySelector('[data-q]').value.trim().toLowerCase();
    const st = v.querySelector('[data-status] input:checked').value;
    v.querySelectorAll('tbody tr').forEach((tr) => { tr.hidden = (q && !tr.dataset.q.includes(q)) || (st && tr.dataset.pub !== st); });
  };
  v.querySelector('[data-q]').addEventListener('input', filter);
  v.querySelector('[data-status]').addEventListener('change', filter);
  v.querySelector('tbody')?.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-move]');
    if (!b) return;
    const ids = list.map((x) => x.id);
    const i = ids.indexOf(b.closest('tr').dataset.id);
    const j = i + Number(b.dataset.move);
    [ids[i], ids[j]] = [ids[j], ids[i]];
    try {
      await api(`/admin/${kind}/order`, { method: 'POST', body: { ids } });
      store.state[kind] = ids.map((id) => list.find((x) => x.id === id));
      collectionList(v, kind);
      toast('Order saved');
    } catch (err) { toast(err.message, 'error'); }
  });
}

function itemEditor(v, kind, id) {
  const c = COLL[kind];
  const isNew = id === 'new';
  const item = isNew ? c.blank() : store.state[kind].find((x) => x.id === id);
  if (!item) { v.innerHTML = `${head('Not found')}<p><a href="#/${kind}">← Back to ${c.title}</a></p>`; return; }

  v.innerHTML = `
    ${head(isNew ? `New ${c.one}` : (item.title || item.year), `<a href="#/${kind}">← All ${c.title.toLowerCase()}</a>${COLLECTIONS[kind] ? ` · ${limitLine(kind)}` : ''}`,
      `${!isNew ? `<a class="btn btn--ghost" href="${c.view(item)}" target="_blank" rel="noopener">View on site ↗</a><button type="button" class="btn btn--danger-ghost" data-del>Delete</button>` : ''}
       <button type="button" class="btn btn--primary" data-save>${isNew ? 'Create' : 'Save changes'}</button>`)}
    <section class="panel" data-form></section>`;
  const form = buildForm(c.fields, item, { forKey: kind, onDirty: markDirty });
  v.querySelector('[data-form]').append(form.el);

  v.querySelector('[data-save]').addEventListener('click', (e) => {
    const val = form.value();
    const missing = c.fields.filter((f) => f.required && !String(f.key.split('.').reduce((o, k) => o?.[k], val) ?? '').trim());
    if (missing.length) { toast(`Please fill in: ${missing.map((f) => f.label).join(', ')}`, 'error'); return; }
    save(e.currentTarget, async () => {
      const saved = await api(isNew ? `/admin/${kind}` : `/admin/${kind}/${id}`, { method: isNew ? 'POST' : 'PUT', body: val });
      const list = store.state[kind];
      const i = list.findIndex((x) => x.id === saved.id);
      if (i >= 0) list[i] = saved; else if (kind === 'milestones' || kind === 'chapters') list.push(saved); else list.unshift(saved);
      if (isNew) { dirty = false; location.hash = `#/${kind}/${saved.id}`; }
    }).catch(() => {});
  });
  v.querySelector('[data-del]')?.addEventListener('click', async () => {
    if (!(await confirmBox(`Delete “${item.title || item.year}”? This cannot be undone.`))) return;
    try {
      await api(`/admin/${kind}/${id}`, { method: 'DELETE' });
      store.state[kind] = store.state[kind].filter((x) => x.id !== id);
      dirty = false;
      toast('Deleted');
      location.hash = `#/${kind}`;
    } catch (err) { toast(err.message, 'error'); }
  });
}

// ═════════ Submissions ═════════
function submissionList(v) {
  const list = store.state.submissions;
  v.innerHTML = `
    ${head('Submissions', 'Stories, photographs and videos sent from the Share Your Story page. Nothing is public until you approve it.')}
    <div class="panel">
      <div class="seg seg--tabs" data-status>
        ${[['new', 'New'], ['approved', 'Approved'], ['rejected', 'Rejected'], ['', 'All']].map(([k, l], i) => `<label><input type="radio" name="st" value="${k}" ${i === 0 ? 'checked' : ''}> ${l} (${k ? list.filter((x) => x.status === k).length : list.length})</label>`).join('')}
      </div>
      ${list.length ? `<table class="table"><thead><tr><th>Story</th><th>From</th><th>Files</th><th>Received</th><th>Status</th></tr></thead><tbody>
        ${list.map((x) => `<tr data-st="${x.status}">
          <td><a class="cell-link" href="#/submissions/${x.id}"><b>${esc(x.title)}</b><small>${esc(x.format)}</small></a></td>
          <td>${esc(x.anonymous ? `${x.name || '—'} (anonymous)` : x.name)}</td>
          <td>${x.files.length}</td><td>${when(x.createdAt)}</td>
          <td><span class="pill pill--${x.status}">${x.status}</span></td></tr>`).join('')}
      </tbody></table>` : '<div class="empty-admin"><p>No submissions yet.</p></div>'}
    </div>`;
  const filter = () => {
    const st = v.querySelector('[data-status] input:checked').value;
    v.querySelectorAll('tbody tr').forEach((tr) => { tr.hidden = st && tr.dataset.st !== st; });
  };
  v.querySelector('[data-status]').addEventListener('change', filter);
  filter();
}

function submissionView(v, id) {
  const x = store.state.submissions.find((s) => s.id === id);
  if (!x) { v.innerHTML = `${head('Not found')}<a href="#/submissions">← Submissions</a>`; return; }
  const fileUrl = (f) => (f.url ? assetUrl(f.url) : assetUrl(`/api/admin/files/${f.file}`));
  const row = (k, val) => (val ? `<dt>${k}</dt><dd>${esc(val)}</dd>` : '');
  v.innerHTML = `
    ${head(x.title, `<a href="#/submissions">← All submissions</a> · received ${when(x.createdAt)}`, `<span class="pill pill--${x.status}">${x.status}</span>`)}
    <div class="cols cols--wide">
      <section class="panel">
        <h2>The story</h2>
        <div class="story-text">${esc(x.description).split(/\n{2,}/).map((p) => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('')}</div>
        ${x.files.length ? `<h2 class="mt">Files</h2><div class="sub-files">${x.files.map((f) => f.kind === 'video'
          ? `<figure><video src="${esc(fileUrl(f))}" controls preload="metadata"></video><figcaption>${esc(f.name)} · ${bytes(f.bytes)}</figcaption></figure>`
          : `<figure><a href="${esc(fileUrl(f))}" target="_blank" rel="noopener"><img src="${esc(fileUrl(f))}" alt=""></a><figcaption>${esc(f.name)} · ${bytes(f.originalBytes)} → ${bytes(f.bytes)}</figcaption></figure>`).join('')}</div>` : ''}
      </section>
      <aside class="panel">
        <h2>Details</h2>
        <dl class="dl">
          ${row('Format', x.format)}${row('When', x.date)}${row('Where', x.location)}${row('People', x.people)}
          ${row('Name', x.name)}${row('Email', x.email)}${row('Connection', x.relation)}
          <dt>Credit</dt><dd>${x.anonymous ? 'Publish without name' : 'Publish with name'}</dd>
          <dt>Consent</dt><dd>${x.consent ? '✓ Permission to publish given' : '✗ No permission'}</dd>
        </dl>
        <label class="f mt"><span class="f__label">Editor’s note (private)</span><textarea class="input" rows="3" data-note>${esc(x.note || '')}</textarea></label>
        <div class="stack mt">
          <button class="btn btn--primary" data-publish ${x.consent ? '' : 'disabled'}>Approve &amp; add to Chronicles (as draft)</button>
          <button class="btn" data-status="rejected">Reject</button>
          <button class="btn btn--ghost" data-status="new">Mark as new</button>
          <button class="btn btn--danger-ghost" data-del>Delete submission</button>
        </div>
      </aside>
    </div>`;

  const note = () => v.querySelector('[data-note]').value;
  v.addEventListener('click', async (e) => {
    try {
      const st = e.target.closest('[data-status]')?.dataset.status;
      if (st) {
        Object.assign(x, await api(`/admin/submissions/${id}`, { method: 'PUT', body: { status: st, note: note() } }));
        toast(`Marked as ${st}`);
        return route();
      }
      if (e.target.closest('[data-publish]')) {
        await api(`/admin/submissions/${id}`, { method: 'PUT', body: { status: x.status, note: note() } });
        const entry = await api(`/admin/submissions/${id}/publish`, { method: 'POST' });
        await refresh();
        toast('Added to Chronicles as a draft: review and publish it there.');
        location.hash = `#/chronicles/${entry.id}`;
      }
      if (e.target.closest('[data-del]') && (await confirmBox('Delete this submission and its files?'))) {
        await api(`/admin/submissions/${id}`, { method: 'DELETE' });
        await refresh();
        location.hash = '#/submissions';
      }
    } catch (err) { toast(err.message, 'error'); }
  });
}

// ═════════ Media library ═════════
function mediaView(v) {
  const s = store.state;
  const usage = s.usage || {};
  const total = s.media.reduce((n, m) => n + m.bytes, 0);
  const orig = s.media.reduce((n, m) => n + (m.originalBytes || m.bytes), 0);
  const folders = [...new Set(s.media.map((m) => m.folder || 'other'))];
  const label = (k) => SECTIONS[k]?.label || COLLECTIONS[k]?.label || (k === 'archive' ? 'Site archive (imported)' : k);

  v.innerHTML = `
    ${head('Media library', `${s.media.length} files · ${bytes(total)} on the server${orig > total ? ` (uploads were ${bytes(orig)} before compression)` : ''}`,
      '<button class="btn btn--primary" data-up="image">+ Upload image</button><button class="btn" data-up="video">+ Upload video</button>')}
    <div class="panel">
      <div class="list-tools">
        <input class="input input--sm" type="search" placeholder="Search by name or alt text…" data-q>
        <select class="input input--sm" data-folder><option value="">All sections</option>${folders.map((f) => `<option value="${esc(f)}">${esc(label(f))}</option>`).join('')}</select>
        <select class="input input--sm" data-kind><option value="">Images &amp; videos</option><option value="image">Images</option><option value="video">Videos</option></select>
      </div>
      <div class="media-grid">${s.media.map((m) => {
        const used = usage[m.id] || [];
        return `
        <article class="mcard" data-id="${m.id}" data-folder="${esc(m.folder || 'other')}" data-kind="${m.kind}" data-q="${esc(`${m.name} ${m.alt || ''}`.toLowerCase())}">
          <div class="mcard__thumb">${m.kind === 'video' ? `<video src="${esc(assetUrl(m.url))}" preload="metadata" controls></video>` : `<a href="${esc(assetUrl(m.url))}" target="_blank" rel="noopener"><img src="${esc(assetUrl(m.url))}" alt="" loading="lazy"></a>`}</div>
          <div class="mcard__body">
            <p class="mcard__name" title="${esc(m.name)}">${esc(m.name)}</p>
            <p class="mcard__meta">${m.kind === 'image' ? `${m.width}×${m.height} · ` : ''}${m.originalBytes && m.originalBytes !== m.bytes ? `${bytes(m.originalBytes)} → <b>${bytes(m.bytes)}</b> (−${Math.round((1 - m.bytes / m.originalBytes) * 100)}%)` : `<b>${bytes(m.bytes)}</b>`}</p>
            <p class="mcard__used">${used.length ? `Used in: ${used.map(esc).join(', ')}` : '<span class="muted">Not used yet</span>'}</p>
            ${m.kind === 'image' ? `<input class="input input--sm" data-alt value="${esc(m.alt || '')}" placeholder="Alt text">` : ''}
            <div class="mcard__tools">
              <button class="btn btn--sm btn--ghost" data-copy>Copy link</button>
              <button class="btn btn--sm btn--danger-ghost" data-del ${used.length ? 'disabled title="Replace it where it is used first"' : ''}>Delete</button>
            </div>
          </div>
        </article>`;
      }).join('')}</div>
    </div>`;

  const filter = () => {
    const q = v.querySelector('[data-q]').value.trim().toLowerCase();
    const folder = v.querySelector('[data-folder]').value;
    const kind = v.querySelector('[data-kind]').value;
    v.querySelectorAll('.mcard').forEach((c) => { c.hidden = (q && !c.dataset.q.includes(q)) || (folder && c.dataset.folder !== folder) || (kind && c.dataset.kind !== kind); });
  };
  ['input', 'change'].forEach((t) => v.querySelector('.list-tools').addEventListener(t, filter));

  v.addEventListener('click', async (e) => {
    const up = e.target.closest('[data-up]');
    if (up) {
      const m = await pickMedia({ forKey: 'chronicles', kind: up.dataset.up });
      if (m) { await refresh(); route(); }
      return;
    }
    const card = e.target.closest('.mcard');
    if (!card) return;
    const m = s.media.find((x) => x.id === card.dataset.id);
    if (e.target.closest('[data-copy]')) {
      await navigator.clipboard.writeText(new URL(assetUrl(m.url), location.href).href);
      toast('Link copied');
    }
    if (e.target.closest('[data-del]') && (await confirmBox(`Delete ${m.name}?`))) {
      try {
        await api(`/admin/media/${m.id}`, { method: 'DELETE' });
        await refresh();
        route();
        toast('Deleted');
      } catch (err) { toast(err.message, 'error'); }
    }
  });
  v.addEventListener('change', async (e) => {
    if (e.target.dataset.alt === undefined) return;
    const id = e.target.closest('.mcard').dataset.id;
    try {
      const m = await api(`/admin/media/${id}`, { method: 'PATCH', body: { alt: e.target.value } });
      Object.assign(s.media.find((x) => x.id === id), m);
      toast('Alt text saved');
    } catch (err) { toast(err.message, 'error'); }
  });
}

// ═════════ Settings ═════════
function settingsView(v) {
  const s = store.state;
  const rows = [
    ...PAGES.flatMap((p) => p.sections.filter((sec) => sec.images?.length).map((sec) => [sec.id, `${p.label} › ${sec.label}`, sec.images.some((i) => i.gallery)])),
    ...Object.entries(COLLECTIONS).map(([k, c]) => [k, c.label, true]),
  ];
  v.innerHTML = `
    ${head('Settings', 'Upload rules for each section. Every image is converted to WebP, resized to the max width and compressed until it is close to the target size.')}
    <section class="panel">
      <h2>Image limits by section</h2>
      <p class="hint">No single image upload can exceed ${HARD_MAX_MB} MB, whatever is set here. Lower targets mean faster pages; 150–350 KB suits most photographs.</p>
      <table class="table table--limits">
        <thead><tr><th>Section</th><th>Images allowed</th><th>Max upload (MB)</th><th>Max width (px)</th><th>Target size (KB)</th><th></th></tr></thead>
        <tbody>${rows.map(([key, label, multi]) => {
          const l = s.effectiveLimits[key];
          return `<tr data-key="${key}">
            <td><b>${esc(label)}</b></td>
            <td>${multi ? `<input class="input input--sm" type="number" min="1" max="50" name="maxCount" value="${l.maxCount}">` : '<span class="muted">1 per slot</span><input type="hidden" name="maxCount" value="' + l.maxCount + '">'}</td>
            <td><input class="input input--sm" type="number" min="0.1" max="${HARD_MAX_MB}" step="0.5" name="maxMB" value="${l.maxMB}"></td>
            <td><input class="input input--sm" type="number" min="320" max="4000" step="10" name="maxWidth" value="${l.maxWidth}"></td>
            <td><input class="input input--sm" type="number" min="30" max="2000" step="10" name="targetKB" value="${l.targetKB}"></td>
            <td><button class="btn btn--sm" data-save-row>Save</button></td>
          </tr>`;
        }).join('')}</tbody>
      </table>
    </section>
    <section class="panel">
      <h2>Video uploads</h2>
      <div class="inline-form">
        <label class="f"><span class="f__label">Largest video file (MB)</span><input class="input" type="number" min="1" max="200" data-video value="${s.settings.videoMaxMB}"></label>
        <button class="btn" data-save-video>Save</button>
      </div>
      <p class="hint">Videos are stored as uploaded. For long films, upload to YouTube and paste the link instead.</p>
    </section>
    <section class="panel">
      <h2>Master admin account</h2>
      <p>Signed in as <b>${esc(me.email)}</b>. The email and password are set in the server’s <code>.env</code> file (<code>ADMIN_EMAIL</code>, <code>ADMIN_PASSWORD</code>); change them there and restart the server.</p>
    </section>`;

  v.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-save-row]');
    if (b) {
      const tr = b.closest('tr');
      const body = Object.fromEntries([...tr.querySelectorAll('input')].map((i) => [i.name, Number(i.value)]));
      try {
        s.effectiveLimits[tr.dataset.key] = await api(`/admin/limits/${tr.dataset.key}`, { method: 'PUT', body });
        toast('Limits saved');
      } catch (err) { toast(err.message, 'error'); }
    }
    if (e.target.closest('[data-save-video]')) {
      try {
        s.settings = await api('/admin/settings', { method: 'PUT', body: { videoMaxMB: Number(v.querySelector('[data-video]').value) } });
        toast('Saved');
      } catch (err) { toast(err.message, 'error'); }
    }
  });
}

start();
