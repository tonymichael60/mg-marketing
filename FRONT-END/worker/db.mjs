// The saved projects and client logos (Cloudflare D1). The tables are made the first time an admin opens the portal,
// filled with what the static site shows, so everything already on the site can be edited there too.
import { PROJECTS, CLIENTS } from './seed.mjs';

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS projects (id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT NOT NULL UNIQUE, title TEXT NOT NULL,
    summary TEXT NOT NULL DEFAULT '', cover TEXT NOT NULL, pages TEXT NOT NULL DEFAULT '[]', visible INTEGER NOT NULL DEFAULT 1, position INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS clients (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, logo TEXT NOT NULL,
    w INTEGER NOT NULL, h INTEGER NOT NULL, position INTEGER NOT NULL)`,
];
const project = r => ({ ...r, pages: JSON.parse(r.pages), visible: !!r.visible });

export async function readAll(env) {
  const [p, c] = await env.DB.batch([
    env.DB.prepare('SELECT * FROM projects ORDER BY position, id'), env.DB.prepare('SELECT * FROM clients ORDER BY position, id')]);
  return { projects: p.results.map(project), clients: c.results };
}

// What visitors see. Until the portal has been opened once there are no tables, and the static page stands as it is.
export async function readSite(env) {
  if (!await env.DB.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'clients'").first()) return null;
  const all = await readAll(env);
  return { projects: all.projects.filter(p => p.visible), clients: all.clients };
}

export async function setUp(env) {
  if (await env.DB.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'clients'").first()) return;
  // One batch, so it happens completely or not at all; fixed ids, so two at once cannot add anything twice.
  await env.DB.batch([
    ...SCHEMA.map(s => env.DB.prepare(s)),
    ...PROJECTS.map((p, i) => env.DB.prepare('INSERT OR IGNORE INTO projects (id, slug, title, cover, pages, position) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(i + 1, p.slug, p.title, p.cover, JSON.stringify(p.pages), i)),
    ...CLIENTS.map(([name, file, w, h], i) => env.DB.prepare('INSERT OR IGNORE INTO clients (id, name, logo, w, h, position) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(i + 1, name, `/assets/client-${file}.png`, w, h, i)),
  ]);
}
