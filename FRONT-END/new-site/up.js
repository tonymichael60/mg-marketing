// The admin portal: projects and client logos. Pictures are resized here, in the browser, before they are uploaded, so the
// site stays quick and the server has nothing to work out. worker/admin.mjs checks and saves everything.
const $ = (s, r = document) => r.querySelector(s);
const list = $('#list'), status = $('#status');
let data = { projects: [], clients: [] }, tab = 'projects';

const el = (tag, props = {}, ...children) => { const e = Object.assign(document.createElement(tag), props); e.append(...children); return e; };
const say = (text, bad = false) => { status.textContent = text; status.classList.toggle('bad', bad); };

async function call(method, path, body) {
  const picture = body instanceof Blob;
  let res;
  try {
    // Access answers an expired sign-in with a redirect to its login page, which must not be followed here.
    res = await fetch(`/up/api/${path}`, { method, redirect: 'manual', body: picture || body === undefined ? body : JSON.stringify(body), headers: body === undefined ? {} : { 'Content-Type': picture ? body.type : 'application/json' } });
  } catch { throw new Error('No connection. Check your internet and try again.'); }
  if (res.type === 'opaqueredirect' || res.status === 401 || res.status === 403) throw new Error('You have been signed out. Reload the page to sign in again.');
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(out.error || 'Something went wrong. Please try again.');
  return out;
}

/* The list */
const HINTS = {
  projects: 'These show under “Latest work”, in this order. The first 12 are in the sliding row; every one also has its own page.',
  clients: 'These fill the three rows under “Trusted by 100+ brands”, in this order.',
};
function draw() {
  document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === tab));
  $('#hint').textContent = HINTS[tab];
  $('#add').textContent = tab === 'projects' ? 'Add project' : 'Add client logo';
  const rows = data[tab], isProject = tab === 'projects';
  list.replaceChildren(...rows.map((r, i) => {
    const name = isProject ? r.title : r.name;
    const button = (text, label, onclick, props = {}) => { const b = el('button', { type: 'button', textContent: text, onclick, ...props }); b.setAttribute('aria-label', label); return b; };
    const pic = el('img', { className: isProject ? 'thumb' : 'thumb is-logo', src: isProject ? r.cover : r.logo, alt: '' });
    const label = el('div', { className: 'name', textContent: name });
    if (isProject) label.append(el('small', { textContent: r.visible ? `/work/${r.slug}` : 'Hidden from the site' }));
    return el('li', { className: isProject && !r.visible ? 'is-off' : '' }, isProject ? pic : el('div', { className: 'thumbbox' }, pic), label,
      el('div', { className: 'acts' },
        button('↑', `Move ${name} up`, () => move(i, -1), { className: 'move', disabled: !i }),
        button('↓', `Move ${name} down`, () => move(i, 1), { className: 'move', disabled: i === rows.length - 1 }),
        button('Edit', `Edit ${name}`, () => (isProject ? editProject : editClient)(r)),
        button('Delete', `Delete ${name}`, () => remove(r, name), { className: 'danger' })));
  }));
}
async function change(doing, done, action) {
  list.inert = true; say(doing);
  try { data = await action(); draw(); say(done); } catch (e) { say(e.message, true); } finally { list.inert = false; }
}
function move(i, by) {
  const ids = data[tab].map(r => r.id);
  [ids[i], ids[i + by]] = [ids[i + by], ids[i]];
  change('Saving the order…', 'Order saved.', () => call('PUT', `order/${tab}`, ids));
}
function remove(r, name) {
  if (confirm(`Delete “${name}” from the site? This cannot be undone.`)) change('Deleting…', `“${name}” is deleted.`, () => call('DELETE', `${tab}/${r.id}`));
}
document.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { tab = b.dataset.tab; say(''); draw(); }));
$('#add').addEventListener('click', () => (tab === 'projects' ? editProject : editClient)());

/* Pictures. A picture is { src, w, h } once saved; before that also { blob }, with src showing it from memory. */
async function open(file) {
  const img = new Image();
  img.src = URL.createObjectURL(file);
  try { await img.decode(); } catch { URL.revokeObjectURL(img.src); throw new Error(`“${file.name}” could not be opened as a picture.`); }
  // An SVG can come without a size of its own.
  return { img, w: img.naturalWidth || 960, h: img.naturalHeight || 640 };
}
const canvasOf = (w, h) => el('canvas', { width: w, height: h });
async function toPicture(canvas, type = 'image/jpeg') {
  const blob = await new Promise(r => canvas.toBlob(r, type, 0.86));
  if (!blob) throw new Error('That picture is too large for this browser.');
  return { blob, src: URL.createObjectURL(blob), w: canvas.width, h: canvas.height };
}
const upload = async p => (p.blob ? { src: (await call('POST', 'image', p.blob)).src, w: p.w, h: p.h } : { src: p.src, w: p.w, h: p.h });

async function toCover(file) {
  const { img, w, h } = await open(file), c = canvasOf(1600, 1067), x = c.getContext('2d'), k = Math.max(c.width / w, c.height / h);
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  x.imageSmoothingQuality = 'high';
  x.drawImage(img, (c.width - w * k) / 2, (c.height - h * k) / 2, w * k, h * k);
  URL.revokeObjectURL(img.src);
  return toPicture(c);
}

// Case study pages: 1800 wide at most, cut into pieces 2000 high, which load one after another as the reader scrolls.
const PAGE_W = 1800, PIECE_H = 2000;
async function pieces(w, h, paint) {
  const out = [];
  for (let top = 0; top < h; top += PIECE_H) {
    const c = canvasOf(w, Math.min(PIECE_H, h - top));
    await paint(c, top);
    out.push(await toPicture(c));
  }
  return out;
}
async function toPages(file) {
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
    const pdfjs = await import('/vendor/pdfjs/pdf.min.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = '/vendor/pdfjs/pdf.worker.min.mjs';
    const task = pdfjs.getDocument({ data: await file.arrayBuffer(), wasmUrl: '/vendor/pdfjs/wasm/', isEvalSupported: false });
    let pdf;
    try { pdf = await task.promise; } catch (e) { throw new Error(e.name === 'PasswordException' ? `“${file.name}” is locked with a password.` : `“${file.name}” could not be opened as a PDF.`); }
    const out = [];
    for (let n = 1; n <= pdf.numPages; n++) {
      const page = await pdf.getPage(n), scale = PAGE_W / page.getViewport({ scale: 1 }).width;
      const h = Math.round(page.getViewport({ scale }).height);
      out.push(...await pieces(PAGE_W, h, (canvas, top) => page.render({ canvas, viewport: page.getViewport({ scale, offsetY: -top }), background: '#fff' }).promise));
    }
    await task.destroy();
    return out;
  }
  const { img, w, h } = await open(file), W = Math.min(PAGE_W, w), k = W / w;
  const out = await pieces(W, Math.max(1, Math.round(h * k)), (c, top) => {
    const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    x.imageSmoothingQuality = 'high';
    x.drawImage(img, 0, -top, W, h * k);
  });
  URL.revokeObjectURL(img.src);
  return out;
}

// The site paints every logo white, so only its outline counts: a logo on a plain background would be a white box.
function readLogo({ img, w, h }) {
  const k = Math.min(1, 1200 / Math.max(w, h)), c = canvasOf(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)));
  const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(img, 0, 0, c.width, c.height);
  const px = x.getImageData(0, 0, c.width, c.height), W = c.width, H = c.height;
  const corners = [0, W - 1, (H - 1) * W, H * W - 1].map(i => px.data.slice(i * 4, i * 4 + 4));
  return { c, x, px, corners, solid: corners.every(p => p[3] > 250) };
}
async function toLogo({ c, x, px, corners }, cut) {
  const d = new Uint8ClampedArray(px.data), W = c.width, H = c.height;
  if (cut) {
    // See-through where the colour is that of the corners, with a soft edge in between.
    for (let i = 0; i < d.length; i += 4) {
      const far = Math.min(...corners.map(p => Math.hypot(d[i] - p[0], d[i + 1] - p[1], d[i + 2] - p[2])));
      d[i + 3] = Math.min(d[i + 3], (far - 24) * 4);
    }
  }
  let l = W, t = H, r = -1, b = -1;
  for (let y = 0; y < H; y++) for (let i = 0; i < W; i++) if (d[(y * W + i) * 4 + 3] > 20) { l = Math.min(l, i); r = Math.max(r, i); t = Math.min(t, y); b = Math.max(b, y); }
  if (r < 0) throw new Error('Nothing is left of this logo. Try another file.');
  x.putImageData(new ImageData(d, W, H), 0, 0);
  // The empty margin goes, so all logos look the same size.
  const w = r - l + 1, h = b - t + 1, k = Math.min(1, 480 / w, 320 / h), out = canvasOf(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)));
  const o = out.getContext('2d');
  o.imageSmoothingQuality = 'high';
  o.drawImage(c, l, t, w, h, 0, 0, out.width, out.height);
  return toPicture(out, 'image/png');
}

/* The two forms */
function setUpForm(dialog, save) {
  const form = $('form', dialog), error = $('.error', dialog), buttons = [...dialog.querySelectorAll('.foot button')], go = $('[value="save"]', dialog);
  let busy = false, changed = false;
  const fields = [...form.children].filter(e => !e.matches('.foot, .error'));
  const leave = () => !busy && (!changed || confirm('Close without saving? Your changes will be lost.'));
  const work = async (text, action) => {
    if (busy) return;
    // Nothing can be edited meanwhile: a picture moved or removed during the upload would end up in the wrong place.
    busy = true; fields.forEach(f => { f.inert = true; }); error.textContent = ''; go.textContent = text; buttons.forEach(b => { b.disabled = true; });
    try { return await action(t => { go.textContent = t; }); } catch (e) { error.textContent = e.message; error.scrollIntoView({ block: 'nearest' }); } finally { busy = false; fields.forEach(f => { f.inert = false; }); go.textContent = 'Save'; buttons.forEach(b => { b.disabled = false; }); }
  };
  form.addEventListener('submit', e => { e.preventDefault(); work('Saving…', async tell => { await save(tell); changed = false; busy = false; dialog.close(); }); });
  $('.cancel', dialog).addEventListener('click', () => { if (leave()) { changed = false; dialog.close(); } });
  dialog.addEventListener('cancel', e => { if (leave()) changed = false; else e.preventDefault(); });
  // A browser lets a second Esc through whatever "cancel" says: put the form back.
  dialog.addEventListener('close', () => { if (busy || changed) dialog.showModal(); });
  form.addEventListener('input', () => { changed = true; });
  dialog.addEventListener('click', e => { if (e.target.closest('.pages button')) changed = true; });
  addEventListener('beforeunload', e => { if (busy || changed) e.preventDefault(); });
  return { form, work, open(title, values) { form.reset(); changed = false; error.textContent = ''; $('h2', dialog).textContent = title; for (const [k, v] of Object.entries(values)) { const f = form.elements[k]; if (f.type === 'checkbox') f.checked = v; else f.value = v; } dialog.showModal(); dialog.scrollTop = 0; } };
}
const onFile = (id, action) => $(id).addEventListener('change', e => { const files = [...e.target.files]; e.target.value = ''; if (files.length) action(files); });
// was: the entry as it was when the form was opened, so that a change made meanwhile by another admin is not overwritten.
const send = (kind, row, body) => (row ? call('PUT', `${kind}/${row.id}`, { ...body, was: row }) : call('POST', kind, body));

const MAX_PAGES = 60;   // as in worker/admin.mjs
let editing = null, cover = null, pages = [];
const project = setUpForm($('#project'), async tell => {
  const f = project.form.elements;
  if (!cover) throw new Error('Choose a main picture.');
  if (pages.length > MAX_PAGES) throw new Error(`A case study can have ${MAX_PAGES} pictures at most; this one has ${pages.length}. Remove some first.`);
  const total = [cover, ...pages].filter(p => p.blob).length;
  let done = 0;
  // Each uploaded picture is remembered at once: after a failure, Save carries on from there.
  const put = async p => { if (!p.blob) return p; tell(`Uploading ${++done} of ${total}…`); return upload(p); };
  cover = await put(cover);
  for (let i = 0; i < pages.length; i++) pages[i] = await put(pages[i]);
  tell('Saving…');
  data = await send('projects', editing, { title: f.title.value, summary: f.summary.value, visible: f.visible.checked, cover: cover.src, pages: pages.map(({ src, w, h }) => ({ src, w, h })) });
  draw(); say(`“${f.title.value.trim()}” is saved${f.visible.checked ? ' and live' : ''}.`);
});
function drawCover() { $('#cover').replaceChildren(...(cover ? [el('img', { src: cover.src, alt: 'Main picture' })] : [])); }
function drawPages() {
  $('#pages').replaceChildren(...pages.map((p, i) => {
    const button = (text, label, onclick, disabled = false) => { const b = el('button', { type: 'button', textContent: text, disabled, onclick: () => { onclick(); drawPages(); } }); b.setAttribute('aria-label', `${label} picture ${i + 1}`); return b; };
    const swap = by => () => { [pages[i], pages[i + by]] = [pages[i + by], pages[i]]; };
    return el('li', {}, el('img', { src: p.src, alt: `Case study picture ${i + 1}`, loading: 'lazy' }),
      el('div', {}, button('←', 'Move back', swap(-1), !i), button('×', 'Remove', () => pages.splice(i, 1)), button('→', 'Move on', swap(1), i === pages.length - 1)));
  }));
}
function editProject(p) {
  editing = p || null; cover = p ? { src: p.cover, w: 1600, h: 1067 } : null; pages = p ? [...p.pages] : [];
  drawCover(); drawPages();
  project.open(p ? 'Edit project' : 'Add project', { title: p?.title || '', summary: p?.summary || '', visible: p ? p.visible : true });
}
onFile('#cover-file', ([file]) => project.work('Reading…', async () => { cover = await toCover(file); drawCover(); }));
onFile('#pages-file', files => project.work('Reading…', async () => {
  // page-2 before page-10.
  files.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  for (const file of files) { pages.push(...await toPages(file)); drawPages(); }
  if (pages.length > MAX_PAGES) throw new Error(`That makes ${pages.length} pictures; a case study can have ${MAX_PAGES} at most. Remove some before saving.`);
}));

let logo = null, source = null;
const cut = $('#cut'), cutBox = $('input', cut);
const client = setUpForm($('#client'), async tell => {
  if (!logo) throw new Error('Choose a logo.');
  tell('Uploading…');
  logo = await upload(logo);
  const name = client.form.elements.name.value;
  data = await send('clients', editing, { name, logo: logo.src, w: logo.w, h: logo.h });
  draw(); say(`“${name.trim()}” is saved and live.`);
});
function drawLogo() { $('#logo').replaceChildren(...(logo ? [el('img', { src: logo.src, alt: 'Logo as shown on the site' })] : [])); }
function editClient(c) {
  editing = c || null; source = null; logo = c ? { src: c.logo, w: c.w, h: c.h } : null; cut.hidden = true;
  drawLogo();
  client.open(c ? 'Edit client logo' : 'Add client logo', { name: c?.name || '' });
}
onFile('#logo-file', ([file]) => client.work('Reading…', async () => {
  const opened = await open(file);
  source = readLogo(opened);
  URL.revokeObjectURL(opened.img.src);
  cut.hidden = !source.solid; cutBox.checked = source.solid;
  logo = await toLogo(source, source.solid); drawLogo();
}));
cutBox.addEventListener('change', () => client.work('Reading…', async () => { logo = await toLogo(source, cutBox.checked); drawLogo(); }));

draw();
change('Loading…', '', () => call('GET', 'data'));
