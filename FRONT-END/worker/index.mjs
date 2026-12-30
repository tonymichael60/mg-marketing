// The site's small backend. Static files are served without it; it runs only for the addresses in wrangler.jsonc.
//   /, /work, /clients   the static page with the saved projects and logos put in (render.mjs)
//   /work/<name>         a page for each project
//   /media/<file>        pictures uploaded in the portal
//   /up                  the admin portal, for signed-in admins only (access.mjs, admin.mjs)
//   /api/enquiry         the "Start a project" form (enquiry.mjs)
import { isAdmin } from './access.mjs';
import { admin } from './admin.mjs';
import { enquiry } from './enquiry.mjs';
import { readSite } from './db.mjs';
import { fillPage, projectPage, sitemap } from './render.mjs';

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url), path = url.pathname;
    if (path === '/up' || path.startsWith('/up/')) return portal(request, env, path);
    if (path === '/api/enquiry') return enquiry(request, env);
    if (path.startsWith('/media/')) return media(request, env, ctx, path);
    if (path.startsWith('/api/') || !['GET', 'HEAD'].includes(request.method)) return env.ASSETS.fetch(request);

    // The database being unreachable must never take the site down: the static page is served as it is.
    const site = await readSite(env).catch(e => { console.error('content not read:', e.message); return null; });
    if (!site) return env.ASSETS.fetch(request);
    if (path === '/sitemap.xml') return sitemap(await plain(env, url, path), site);
    const slug = path.match(/^\/work\/([a-z0-9-]+)$/)?.[1];
    if (slug) {
      const project = site.projects.find(p => p.slug === slug);
      return project ? projectPage(await plain(env, url, '/project'), project) : env.ASSETS.fetch(request);
    }
    if (path.startsWith('/work/')) return env.ASSETS.fetch(request);
    return fillPage(await plain(env, url, path), site);
  },
};

// The static file, always in full: the visitor's "not changed since" headers are about the filled-in page, not this file.
const plain = (env, url, path) => env.ASSETS.fetch(new Request(new URL(path, url)));

async function media(request, env, ctx, path) {
  const name = path.slice(7);
  if (!/^[\w-]+\.(jpg|png|webp)$/.test(name) || !['GET', 'HEAD'].includes(request.method)) return new Response('Not found', { status: 404 });
  const cache = caches.default, key = new Request(new URL(path, request.url));
  const hit = await cache.match(key);
  if (hit) return hit;
  const { value, metadata } = env.MEDIA ? await env.MEDIA.getWithMetadata(name, 'stream') : {};   // none in test versions
  if (!value) return new Response('Not found', { status: 404 });
  // A replaced picture gets a new name, so a name's content never changes.
  const res = new Response(value, { headers: { 'Content-Type': metadata?.type || 'image/jpeg', 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' } });
  ctx.waitUntil(cache.put(key, res.clone()));
  return res;
}

async function portal(request, env, path) {
  const headers = {
    'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin',
    'Content-Security-Policy': "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; font-src 'self' data: blob:; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  };
  const say = (status, text) => new Response(text, { status, headers: { ...headers, 'Content-Type': 'text/plain; charset=utf-8' } });
  if (!env.ACCESS_TEAM || !env.ACCESS_AUD) return say(503, 'The admin portal is not set up yet: ACCESS_TEAM and ACCESS_AUD are missing (see README.md).');
  if (!await isAdmin(request, env)) return say(403, 'Please sign in at https://mediagroots.com/up with an admin account.');
  if (path.startsWith('/up/api/')) {
    const res = await admin(request, env, path.slice(8));
    for (const [k, v] of Object.entries(headers)) res.headers.set(k, v);
    return res;
  }
  if (path === '/up/') return new Response(null, { status: 302, headers: { ...headers, Location: '/up' } });
  if (path !== '/up') return say(404, 'Not found');
  const page = await plain(env, new URL(request.url), '/up');
  const res = new Response(page.body, page);
  for (const h of ['ETag', 'Last-Modified']) res.headers.delete(h);
  for (const [k, v] of Object.entries(headers)) res.headers.set(k, v);
  return res;
}
