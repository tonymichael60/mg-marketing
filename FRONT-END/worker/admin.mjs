// What the portal page (new-site/up.js) asks for. Every request here is from a signed-in admin (index.mjs).
//   GET data                          everything saved
//   POST image                        a picture's bytes; answers with its address
//   POST projects | clients           add
//   PUT, DELETE projects/1 | clients/1
//   PUT order/projects | order/clients   all ids in their new order
import { readAll, setUp } from './db.mjs';

const MAX_IMAGE = 8 * 1024 * 1024, MAX_PAGES = 60;
const reply = (data, status = 200) => Response.json(data, { status });
class Refused extends Error {}
const need = (ok, message) => { if (!ok) throw new Refused(message); };

const text = (v, max, what) => { const s = typeof v === 'string' ? v.trim() : ''; need(s, `${what} is missing.`); need(s.length <= max, `${what} is too long (${max} characters at most).`); return s; };
// Only pictures that belong to this site.
const picture = (v, what) => { need(typeof v === 'string' && /^\/(media|assets)\/[\w-]+\.(jpg|png|webp)$/.test(v), `${what} is missing.`); return v; };
const size = v => { need(Number.isInteger(v) && v > 0 && v <= 20000, 'A picture has no size.'); return v; };

export async function admin(request, env, path) {
  try {
    const { method } = request, [kind, id] = path.split('/');
    // A page on another site must not be able to change anything through a signed-in admin's browser.
    if (method !== 'GET') need(request.headers.get('Origin') === new URL(request.url).origin, 'This request did not come from the portal.');
    if (method === 'GET' && path === 'data') { await setUp(env); return reply(await readAll(env)); }
    if (method === 'POST' && path === 'image') return reply({ src: await saveImage(request, env) });

    const table = kind === 'order' ? id : kind;
    if (!['projects', 'clients'].includes(table)) return reply({ error: 'Not found.' }, 404);
    const db = env.DB, before = await readAll(env);
    if (method === 'PUT' && kind === 'order') {
      const ids = await request.json(), have = before[table].map(r => r.id);
      need(Array.isArray(ids) && ids.length === have.length && have.every(x => ids.includes(x)), 'The list changed in the meantime. Reload the page.');
      await db.batch(ids.map((x, i) => db.prepare(`UPDATE ${table} SET position = ? WHERE id = ?`).bind(i, x)));
      return reply(await readAll(env));
    }
    const row = id === undefined ? null : before[table].find(r => String(r.id) === id);
    if (method === 'POST' ? id !== undefined : !row) return reply({ error: 'It is no longer there. Reload the page.' }, 404);
    if (method === 'DELETE') {
      keepOne(before, table, row, false);
      await db.prepare(`DELETE FROM ${table} WHERE id = ?`).bind(row.id).run();
    } else if (method === 'POST' || method === 'PUT') {
      const d = await request.json();
      need(d && typeof d === 'object', 'That could not be read.');
      need(!row || same(row, d.was), 'Someone else changed this meanwhile. Copy what you need, reload the page and try again.');
      await (table === 'projects' ? saveProject : saveClient)(db, d, row, before);
    } else return reply({ error: 'Not found.' }, 404);
    const after = await readAll(env);
    await tidy(env, before, after);
    return reply(after);
  } catch (e) {
    if (e instanceof Refused || e instanceof SyntaxError) return reply({ error: e instanceof Refused ? e.message : 'That could not be read.' }, 400);
    console.error('portal:', e.stack);
    return reply({ error: 'Something went wrong while saving. Please try again.' }, 500);
  }
}

// Everything but the place in the list, which moving other entries changes too.
const same = (a, b) => { const rest = ({ position, ...r }) => JSON.stringify(r); return !!b && typeof b === 'object' && rest(a) === rest(b); };

// The Work and Clients sections are built around having something to show.
function keepOne(before, table, row, staysVisible) {
  const others = before[table].filter(r => r.id !== row.id && (table === 'clients' || r.visible));
  need(staysVisible || others.length || (table === 'projects' && !row.visible), table === 'clients' ? 'Keep at least one client logo on the site.' : 'Keep at least one project showing on the site.');
}

async function saveProject(db, d, row, before) {
  const title = text(d.title, 90, 'The project name'), cover = picture(d.cover, 'The main picture'), visible = d.visible !== false;
  const summary = typeof d.summary === 'string' ? d.summary.trim() : '';
  need(summary.length <= 5000, 'The text is too long (5000 characters at most).');
  need(Array.isArray(d.pages) && d.pages.length <= MAX_PAGES, `A case study can have ${MAX_PAGES} pictures at most.`);
  const pages = JSON.stringify(d.pages.map(p => ({ src: picture(p?.src, 'A case study picture'), w: size(p.w), h: size(p.h) })));
  if (row) {
    keepOne(before, 'projects', row, visible);
    // The address stays when the name changes, so links to the project keep working.
    await db.prepare('UPDATE projects SET title = ?, summary = ?, cover = ?, pages = ?, visible = ? WHERE id = ?').bind(title, summary, cover, pages, +visible, row.id).run();
    return;
  }
  const base = title.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '') || 'project';
  let slug = base;
  for (let n = 2; before.projects.some(p => p.slug === slug); n++) slug = `${base}-${n}`;
  // New work comes first.
  const first = Math.min(0, ...before.projects.map(p => p.position)) - 1;
  await db.prepare('INSERT INTO projects (slug, title, summary, cover, pages, visible, position) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(slug, title, summary, cover, pages, +visible, first).run();
}

async function saveClient(db, d, row, before) {
  const values = [text(d.name, 80, 'The client name'), picture(d.logo, 'The logo'), size(d.w), size(d.h)];
  if (row) await db.prepare('UPDATE clients SET name = ?, logo = ?, w = ?, h = ? WHERE id = ?').bind(...values, row.id).run();
  else await db.prepare('INSERT INTO clients (name, logo, w, h, position) VALUES (?, ?, ?, ?, ?)').bind(...values, Math.max(0, ...before.clients.map(c => c.position)) + 1).run();
}

async function saveImage(request, env) {
  need(!(Number(request.headers.get('Content-Length')) > MAX_IMAGE), 'That picture is too large.');
  const data = await request.arrayBuffer(), b = new Uint8Array(data, 0, Math.min(12, data.byteLength));
  need(data.byteLength > 12 && data.byteLength <= MAX_IMAGE, 'That picture is empty or too large.');
  // What the file is, from its first bytes: its name and stated type can say anything.
  const is = (at, ...v) => v.every((x, i) => b[at + i] === x);
  const [ext, type] = is(0, 0xff, 0xd8, 0xff) ? ['jpg', 'image/jpeg'] : is(0, 0x89, 0x50, 0x4e, 0x47) ? ['png', 'image/png']
    : is(0, 0x52, 0x49, 0x46, 0x46) && is(8, 0x57, 0x45, 0x42, 0x50) ? ['webp', 'image/webp'] : [];
  need(ext, 'Only JPG, PNG and WebP pictures can be saved.');
  const name = `${crypto.randomUUID()}.${ext}`;
  await env.MEDIA.put(name, data, { metadata: { type } });
  return `/media/${name}`;
}

// Uploaded pictures nothing uses any more are deleted, so the free storage lasts.
async function tidy(env, before, after) {
  const used = s => new Set([...s.projects.flatMap(p => [p.cover, ...p.pages.map(x => x.src)]), ...s.clients.map(c => c.logo)]);
  const now = used(after), gone = [...used(before)].filter(src => src.startsWith('/media/') && !now.has(src));
  const results = await Promise.allSettled(gone.map(src => env.MEDIA.delete(src.slice(7))));
  if (results.some(r => r.status === 'rejected')) console.error('some unused pictures were not deleted');
}
