// Builds a page for each part of the new site from new-site/index.html, so the home page stays the single source:
// each page is the home page's shell (head, header, menu, side index, badge, scripts) with only its own section,
// followed by the Contact section as a closing call to action. Run after editing new-site/index.html:
//   node scripts/new-site-pages.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../new-site');
const home = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');

const pages = [
  {file: 'about.html', title: 'About', ids: ['home']},
  {file: 'services.html', title: 'Services', ids: ['services']},
  {file: 'work.html', title: 'Work', ids: ['work']},
  {file: 'clients.html', title: 'Clients', ids: ['clients']},
  {file: 'faq.html', title: 'FAQ', ids: ['faq']},
  {file: 'contact.html', title: 'Contact', ids: []},
];

function section(id) {
  const m = home.match(new RegExp(`    <section class="sec[^"]*" id="${id}"[\\s\\S]*?\\n    </section>`));
  if (!m) throw new Error(`Section #${id} not found in new-site/index.html`);
  return m[0];
}
function replaceOnce(html, from, to) {
  if (!html.includes(from)) throw new Error(`Expected markup not found: ${from}`);
  return html.replace(from, to);
}

const [before, rest] = home.split('  <main>');
const after = rest.slice(rest.indexOf('  </main>'));
for (const page of pages) {
  const sections = [...page.ids, 'contact'].map(section).join('\n\n');
  let html = `${before}  <main>\n${sections}\n${after}`;
  html = replaceOnce(html, '<title>MediaGroots</title>', `<title>${page.title} — MediaGroots</title>`);
  html = replaceOnce(html, '<a class="top__logo" href="#home"', '<a class="top__logo" href="index.html"');
  html = replaceOnce(html, '<a href="index.html" aria-current="page">Home</a>', '<a href="index.html">Home</a>');
  html = replaceOnce(html, `<a href="${page.file}">`, `<a href="${page.file}">`) // must exist
    .replaceAll(`<a href="${page.file}">`, `<a href="${page.file}" aria-current="page">`); // menu and header bar
  if (!page.ids.includes('work')) html = html.replaceAll('href="#work"', 'href="work.html"');
  html = replaceOnce(html, '<html lang="en">', '<html lang="en">\n<!-- Generated from index.html by scripts/new-site-pages.mjs: edit index.html and re-run it, not this file. -->');
  fs.writeFileSync(path.join(dir, page.file), html);
}
console.log(`Wrote ${pages.length} pages to new-site/.`);
