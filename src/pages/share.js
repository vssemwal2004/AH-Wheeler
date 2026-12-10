// Share Your Story: the contribution form from the site map
// (01 format · 02 context · 03 attribution & consent · 04 review). Files are checked
// in the browser first (images ≤ 10 MB, videos ≤ 50 MB), then again on the server.

import { pageHero, main, initPageHero, done } from './common.js';
import { bootPage } from '../lib/boot.js';
import { f, esc, paras, API, STATIC } from '../lib/content.js';

const MAX_FILES = 4;
const IMAGE_MB = 10;
const VIDEO_MB = 50;
const MB = 1024 * 1024;

bootPage('share', (data, ctx) => {
  const v = (k) => f(data, `share.intro.${k}`);

  main().innerHTML = `
    ${pageHero({ en: 'SHARE YOUR STORY', hi: 'अपनी कहानी', title: v('title'), lede: v('lede'), crumbs: [['Share Your Story']] })}
    <section class="page-section theme-paper">
      <div class="container form-wrap">
        ${data.offline ? '<p class="notice">The submission service is offline on this preview. The form works when the site runs with its server.</p>' : ''}
        <form class="sform" data-form novalidate>
          <fieldset class="sform__step">
            <legend><span class="sform__no">01</span> Choose a format</legend>
            <div class="formats">
              ${[['story', 'Written story', 'A memory, an anecdote, a family account'], ['photo', 'Photograph', 'Old stalls, people, tickets, books, letters'], ['video', 'Video', 'An interview, footage, an oral history']].map(([val, label, hint], i) => `
              <label class="format"><input type="radio" name="format" value="${val}"${i === 0 ? ' checked' : ''}><span class="format__label">${label}</span><span class="format__hint">${hint}</span></label>`).join('')}
            </div>
          </fieldset>

          <fieldset class="sform__step">
            <legend><span class="sform__no">02</span> Add context</legend>
            <div class="grid2">
              <label class="field field--wide"><span>Title *</span><input name="title" required maxlength="200" placeholder="e.g. My father’s stall at Allahabad Junction"></label>
              <label class="field"><span>When</span><input name="date" maxlength="40" placeholder="e.g. 1965, or ‘around 1970’"></label>
              <label class="field"><span>Where</span><input name="location" maxlength="200" placeholder="Station or town"></label>
              <label class="field field--wide"><span>People in the story</span><input name="people" maxlength="300"></label>
              <label class="field field--wide"><span>Your story *</span><textarea name="description" required maxlength="8000" rows="7" placeholder="Tell us what happened, who was there, and what it meant to you."></textarea></label>
              <div class="field field--wide">
                <span>Photographs or video (up to ${MAX_FILES} files · images ${IMAGE_MB} MB each · video ${VIDEO_MB} MB)</span>
                <label class="drop" data-drop>
                  <input type="file" name="files" multiple accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime" data-files>
                  <span class="drop__text">Drop files here or <u>browse</u></span>
                </label>
                <ul class="files" data-file-list></ul>
              </div>
            </div>
          </fieldset>

          <fieldset class="sform__step">
            <legend><span class="sform__no">03</span> Attribution &amp; consent</legend>
            <div class="grid2">
              <label class="field"><span>Your name</span><input name="name" maxlength="120" autocomplete="name"></label>
              <label class="field"><span>Email (not published)</span><input name="email" type="email" maxlength="200" autocomplete="email"></label>
              <label class="field field--wide"><span>Your connection to A.H. Wheeler</span><input name="relation" maxlength="120" placeholder="Reader, former employee, family, partner…"></label>
              <label class="check field--wide"><input type="checkbox" name="anonymous"> Publish my story without my name</label>
              <label class="check field--wide"><input type="checkbox" name="consent" required> ${esc(v('consent'))} *</label>
            </div>
            <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
          </fieldset>

          <div class="sform__step sform__review">
            <p class="legend"><span class="sform__no">04</span> Review &amp; publish</p>
            <p>Our editors read every submission. If it is accepted, it is placed in the Chronicles archive.</p>
            <p class="form-error" data-error role="alert" hidden></p>
            <button class="btn btn--solid" type="submit" data-submit>Send my story</button>
          </div>
        </form>
        <div class="sent" data-sent hidden tabindex="-1">
          <span class="sent__stamp" aria-hidden="true">Received</span>
          <h2 class="h3">Thank you</h2>
          ${paras(v('thanks'))}
        </div>
      </div>
    </section>`;

  const form = main().querySelector('[data-form]');
  const input = form.querySelector('[data-files]');
  const list = form.querySelector('[data-file-list]');
  const errorEl = form.querySelector('[data-error]');
  let files = [];

  const showError = (msg) => { errorEl.textContent = msg; errorEl.hidden = !msg; };
  const fileProblem = (file) => {
    const isVideo = file.type.startsWith('video/');
    const isImage = file.type.startsWith('image/');
    if (!isVideo && !isImage) return `${file.name}: only photographs (JPG, PNG, WebP) and videos (MP4, WebM, MOV).`;
    const max = isVideo ? VIDEO_MB : IMAGE_MB;
    return file.size > max * MB ? `${file.name} is ${(file.size / MB).toFixed(1)} MB; the limit is ${max} MB.` : '';
  };
  const renderFiles = () => {
    list.innerHTML = files.map((file, i) => `<li><span>${esc(file.name)}</span><span class="files__size">${(file.size / MB).toFixed(1)} MB</span><button type="button" data-remove="${i}" aria-label="Remove ${esc(file.name)}">×</button></li>`).join('');
  };
  const addFiles = (incoming) => {
    const problems = [];
    for (const file of incoming) {
      const p = fileProblem(file);
      if (p) problems.push(p);
      else if (files.length < MAX_FILES) files.push(file);
      else problems.push(`At most ${MAX_FILES} files.`);
    }
    showError([...new Set(problems)].join(' '));
    renderFiles();
  };
  input.addEventListener('change', () => { addFiles([...input.files]); input.value = ''; });
  list.addEventListener('click', (e) => {
    const b = e.target.closest('[data-remove]');
    if (b) { files.splice(Number(b.dataset.remove), 1); renderFiles(); }
  });
  const drop = form.querySelector('[data-drop]');
  ['dragenter', 'dragover'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add('is-over'); }));
  ['dragleave', 'drop'].forEach((t) => drop.addEventListener(t, () => drop.classList.remove('is-over')));
  drop.addEventListener('drop', (e) => { e.preventDefault(); addFiles([...e.dataTransfer.files]); });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    if (!String(fd.get('title')).trim() || !String(fd.get('description')).trim()) return showError('Please add a title and your story.');
    if (!fd.get('consent')) return showError('Please confirm permission to publish.');
    if (!fd.get('anonymous') && !String(fd.get('name')).trim()) return showError('Please add your name, or choose to publish without it.');
    fd.delete('files');
    files.forEach((file) => fd.append('files', file));

    if (STATIC) return showError('The submission service is not available on this preview. The form works when the site runs with its server.');
    const btn = form.querySelector('[data-submit]');
    btn.disabled = true;
    btn.textContent = 'Sending…';
    showError('');
    try {
      const res = await fetch(`${API}/api/submissions`, { method: 'POST', body: fd });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || 'The story could not be sent. Please try again.');
      form.hidden = true;
      const sent = main().querySelector('[data-sent]');
      sent.hidden = false;
      sent.focus();
      sent.scrollIntoView({ behavior: ctx.reduce ? 'auto' : 'smooth', block: 'center' });
    } catch (err) {
      showError(err.message === 'Failed to fetch' ? 'The submission service could not be reached. Please try again later.' : err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Send my story';
    }
  });

  initPageHero(ctx);
  done();
}, { share: false });
