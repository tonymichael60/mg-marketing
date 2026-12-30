// Checks the site's pages without a browser: every local file and in-page anchor they point at exists, each page has its
// title, description, canonical link and one <h1>, and the ?v= on scripts and styles matches the file's contents.
//   npm run check     (also the build command: a deploy stops here if something is wrong)
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {fileVersion} from './file-version.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const name = 'new-site', dir = path.join(root, name);
const problems = [], pages = fs.readdirSync(dir).filter(f => f.endsWith('.html'));
const isLocal = u => u && !/^([a-z]+:|\/\/|#|%23|\/cdn-cgi\/)/i.test(u); // %23 is a # inside an inline SVG; /cdn-cgi/ is Cloudflare's own
// Pages are linked without .html (/about), which is the address the host serves them at.
const exists = u => { const p = decodeURIComponent(u.split(/[?#]/)[0]); return p === '/' || fs.existsSync(path.join(dir, p)) || fs.existsSync(path.join(dir, `${p}.html`)); };

for (const page of pages) {
  const html = fs.readFileSync(path.join(dir, page), 'utf8').replace(/<!--(?!seo)[\s\S]*?-->/g, '');
  const bad = msg => problems.push(`${page}: ${msg}`);
  if (!/<title>[^<]+<\/title>/.test(html)) bad('no <title>');
  const hidden = html.includes('content="noindex"'); // the 404 page
  if (!hidden && !/<meta name="description" content="[^"]+/.test(html)) bad('no meta description');
  if (!hidden && !/<link rel="canonical"/.test(html)) bad('no canonical link');
  const h1 = (html.match(/<h1[\s>]/g) || []).length;
  if (h1 !== 1) bad(`${h1} <h1> headings (should be 1)`);
  for (const [, u] of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    if (isLocal(u) && !exists(u)) bad(`missing file ${u}`);
    // #home on the back-to-top arrow is handled in app.js, so it is fine on pages without a hero.
    if (u.startsWith('#') && u !== '#home' && !html.includes(`id="${u.slice(1)}"`)) bad(`no element for ${u}`);
    if (/^\/?\w+\.html$/.test(u)) bad(`${u} redirects: link to it without .html`);
    const v = u.match(/^\/?([\w-]+\.(?:js|css))\?v=(\w+)$/);
    if (v && exists(u) && fileVersion(path.join(dir, v[1])) !== v[2]) bad(`${v[1]} changed since its ?v= was set: run npm run pages`);
  }
}
for (const css of fs.readdirSync(dir).filter(f => f.endsWith('.css')))
  for (const [, u] of fs.readFileSync(path.join(dir, css), 'utf8').matchAll(/url\(["']?([^"')]+)["']?\)/g))
    if (isLocal(u) && !exists(u)) problems.push(`${css}: missing file ${u}`);

if (problems.length) { console.error(`${name}: ${problems.length} problem(s)\n  ${problems.join('\n  ')}`); process.exit(1); }
console.log(`${name}: ${pages.length} pages OK.`);
