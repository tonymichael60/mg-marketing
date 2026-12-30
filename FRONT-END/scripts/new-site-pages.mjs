// Builds a page for each part of the new site from new-site/index.html, so the home page stays the single source:
// each page is the home page's shell (head, header, menu, side index, badge, scripts) with only its own section,
// followed by the Contact section as a closing call to action. Run after editing new-site/index.html:
//   npm run pages
// It also sets the ?v= on each script and stylesheet from the file's contents, so run it after editing those too.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {fileVersion} from './file-version.mjs';

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../new-site');

// ---------- SEO: everything here ends up in <head>, robots.txt, sitemap.xml and llms.txt (none of it is visible on the page) ----------
// The business email is not stored in this file: it is read from the mailto: link in index.html (or set MG_EMAIL).
const SITE = 'https://mediagroots.com';      // the final domain, also while testing elsewhere, so test copies are not the ones indexed
const BIZ = {
  name: 'MediaGroots', phone: '+919544195766', phoneShown: '+91 95441 95766', email: process.env.MG_EMAIL || fs.readFileSync(path.join(dir, 'index.html'), 'utf8').match(/href="mailto:([^"?]+)/)?.[1],
  instagram: 'https://www.instagram.com/mediagroots.marketing', linkedin: 'https://www.linkedin.com/company/mediagroots/',
  city: 'Thodupuzha', region: 'Kerala', country: 'IN',
};
if (!BIZ.email) throw new Error('No mailto: link in index.html: set MG_EMAIL to the business email');
const CITIES = ['Kochi', 'Mumbai', 'Bangalore', 'Mysore', 'Delhi', 'Dubai'];
const COUNTRIES = ['India', 'United Arab Emirates', 'United Kingdom', 'Canada'];
const SERVICES = [
  ['Google Ads', 'Google Search, YouTube and remarketing campaigns managed for cost per lead and return on ad spend.'],
  ['Meta Ads', 'Facebook and Instagram advertising built around cost per customer, with constant creative testing.'],
  ['SEO and AEO', 'Technical, local and content SEO plus answer-engine optimisation so ChatGPT, Perplexity and Google AI Overviews cite you.'],
  ['Conversion API and tracking', 'Meta Conversion API, Google enhanced conversions, GA4 and Tag Manager set up server-side for accurate reporting.'],
  ['AI automation', 'AI workflows, CRM, WhatsApp and email automation that capture leads, follow up and report.'],
  ['Website development', 'Fast, conversion-focused business websites, landing pages and e-commerce built to rank.'],
  ['App development', 'iOS, Android and web apps for booking, ordering, dashboards and customer portals.'],
  ['AI video and content', 'AI-assisted ads, reels, explainers and brand films, plus conversion copywriting and brand identity.'],
];
const PAGES = {
  index:    {path: '',               name: 'Home',     title: 'Digital Marketing Agency in Kochi, Kerala | MediaGroots',
             desc: 'Digital marketing agency in Kerala for brands in India, UAE, UK and Canada: SEO, Google Ads, Meta Ads, AI automation, website and app development.'},
  about:    {path: 'about',     name: 'About',    title: 'About MediaGroots | Growth Marketing Studio, Kerala',
             desc: 'MediaGroots plants strategy, grows content and scales campaigns. A digital marketing and growth studio in Thodupuzha, Kerala, working across India and abroad.'},
  services: {path: 'services',  name: 'Services', title: 'SEO, Google Ads, Meta Ads & AI Automation | MediaGroots',
             desc: 'SEO, Google Ads, Meta Ads, Conversion API tracking, AI automation, website development and app development from one team in Kerala.'},
  work:     {path: 'work',      name: 'Work',     title: 'Website & Campaign Portfolio | MediaGroots',
             desc: 'Recent MediaGroots work: websites for Padathil Stays and Orchid Spell Bee, and branding with lead generation for Conztek Academy in Kochi.'},
  clients:  {path: 'clients',   name: 'Clients',  title: 'Trusted by 100+ Brands | MediaGroots Marketing',
             desc: 'From family businesses to fast-growing academies, 100+ brands trust MediaGroots with their digital marketing, websites and automation.'},
  faq:      {path: 'faq',       name: 'FAQ',      title: 'Digital Marketing FAQ: Costs, SEO, Tracking | MediaGroots',
             desc: 'Answers on Google Ads and Meta Ads costs, Conversion API, SEO timelines, websites, apps and where MediaGroots works: Kochi, Dubai, the UK and Canada.'},
  contact:  {path: 'contact',   name: 'Contact',  title: 'Contact MediaGroots | Marketing Agency in Kochi & Kerala',
             desc: 'Start a project with MediaGroots. Call {phone} or send an email. Thodupuzha, Kerala; serving India, UAE, UK and Canada.'},
};
const esc = t => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const abs = p => `${SITE}/${p}`;
function business() {
  return {
    '@context': 'https://schema.org', '@type': 'ProfessionalService', '@id': `${SITE}/#business`, name: BIZ.name, alternateName: 'Media Groots',
    url: `${SITE}/`, logo: abs('assets/favicon.svg'), image: abs('assets/mg-glass.jpg'),
    description: 'Digital marketing and growth studio: SEO, Google Ads, Meta Ads, Conversion API tracking, AI automation, website development and app development.',
    telephone: BIZ.phone, email: BIZ.email,
    address: {'@type': 'PostalAddress', addressLocality: BIZ.city, addressRegion: BIZ.region, addressCountry: BIZ.country},
    areaServed: [...CITIES.map(c => ({'@type': 'City', name: c})), ...COUNTRIES.map(c => ({'@type': 'Country', name: c}))],
    sameAs: [BIZ.instagram, BIZ.linkedin],
    contactPoint: {'@type': 'ContactPoint', contactType: 'sales', telephone: BIZ.phone, email: BIZ.email, areaServed: ['IN', 'AE', 'GB', 'CA'], availableLanguage: 'English'},
    knowsAbout: SERVICES.map(s => s[0]),
    hasOfferCatalog: {'@type': 'OfferCatalog', name: 'Digital marketing services',
      itemListElement: SERVICES.map(([n, d]) => ({'@type': 'Offer', itemOffered: {'@type': 'Service', name: n, description: d, provider: {'@id': `${SITE}/#business`}}}))},
  };
}
function faqSchema(html) {
  const qa = [...html.matchAll(/<details[^>]*><summary>([\s\S]*?)<\/summary><p>([\s\S]*?)<\/p><\/details>/g)].map(m => [m[1], m[2]].map(t => t.replace(/&amp;/g, '&').replace(/<[^>]+>/g, '').trim()));
  return {'@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: qa.map(([q, a]) => ({'@type': 'Question', name: q, acceptedAnswer: {'@type': 'Answer', text: a}}))};
}
function seoBlock(key, homeHtml) {
  const pg = {...PAGES[key], desc: PAGES[key].desc.replace('{phone}', BIZ.phoneShown)}, url = pg.path ? abs(pg.path) : `${SITE}/`;
  for (const [label, v, lo, hi] of [['title', pg.title, 30, 65], ['description', pg.desc, 120, 165]]) if (v.length < lo || v.length > hi) console.warn(`SEO: ${key} ${label} is ${v.length} characters (aim for ${lo}-${hi})`);
  const ld = [business()];
  if (key === 'index') ld.push({'@context': 'https://schema.org', '@type': 'WebSite', '@id': `${SITE}/#website`, url: `${SITE}/`, name: BIZ.name, publisher: {'@id': `${SITE}/#business`}, inLanguage: 'en'});
  else ld.push({'@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    {'@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/`}, {'@type': 'ListItem', position: 2, name: pg.name, item: url}]});
  if (key === 'faq') ld.push(faqSchema(homeHtml));
  const kw = 'digital marketing agency Kochi, digital marketing Kerala, SEO, Google Ads, Meta Ads, AI automation, website development, app development, Conversion API, marketing agency Mumbai, Bangalore, Mysore, Delhi, Dubai, UAE, UK, Canada, India';
  return `<!--seo:start-->
  <title>${esc(pg.title)}</title>
  <meta name="description" content="${esc(pg.desc)}">
  <meta name="keywords" content="${esc(kw)}">
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
  <link rel="canonical" href="${url}">
  <meta name="theme-color" content="#02070f">
  <meta name="geo.region" content="IN-KL"><meta name="geo.placename" content="Thodupuzha, Kerala">
  <meta property="og:type" content="website"><meta property="og:site_name" content="MediaGroots"><meta property="og:locale" content="en_IN">
  <meta property="og:title" content="${esc(pg.title)}"><meta property="og:description" content="${esc(pg.desc)}"><meta property="og:url" content="${url}">
  <meta property="og:image" content="${abs('assets/mg-glass.jpg')}"><meta property="og:image:width" content="1240"><meta property="og:image:height" content="760"><meta property="og:image:alt" content="MediaGroots glass MG logo">
  <meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(pg.title)}"><meta name="twitter:description" content="${esc(pg.desc)}"><meta name="twitter:image" content="${abs('assets/mg-glass.jpg')}">
${ld.map(o => `  <script type="application/ld+json">${JSON.stringify(o)}</script>`).join('\n')}
  <!--seo:end-->`;
}
const withSeo = (html, key, homeHtml) => html.replace(/<!--seo:start-->[\s\S]*?<!--seo:end-->/, () => seoBlock(key, homeHtml));

let home = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
home = withSeo(home, 'index', home);
home = home.replace(/"([\w-]+\.(?:js|css))\?v=\w+"/g, (_, f) => `"${f}?v=${fileVersion(path.join(dir, f))}"`);
fs.writeFileSync(path.join(dir, 'index.html'), home);

const pages = [
  {file: 'about.html', key: 'about', ids: ['home']},
  {file: 'services.html', key: 'services', ids: ['services']},
  {file: 'work.html', key: 'work', ids: ['work']},
  {file: 'clients.html', key: 'clients', ids: ['clients']},
  {file: 'faq.html', key: 'faq', ids: ['faq']},
  {file: 'contact.html', key: 'contact', ids: []},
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
  let html = withSeo(`${before}  <main>\n${sections}\n${after}`, page.key, home);
  // One <h1> per page: the page's own heading (the home page has it in the hero).
  if (page.key === 'services') html = replaceOnce(html, '<p class="services__note">Ten disciplines. One plan. One team.</p>', '<h1 class="services__note">Ten disciplines. One plan. One team.</h1>');
  else if (page.key !== 'about') html = html.replace(/<h2([^>]*)>([\s\S]*?)<\/h2>/, '<h1$1>$2</h1>');
  html = replaceOnce(html, '<a class="top__logo" href="#home"', '<a class="top__logo" href="/"');
  if (!page.ids.includes('work')) html = html.replaceAll('href="#work"', 'href="/work"');
  html = replaceOnce(html, '<a href="/" aria-current="page">Home</a>', '<a href="/">Home</a>');
  const link = `<a href="/${page.key}">`;
  html = replaceOnce(html, link, link) // must exist
    .replaceAll(link, link.replace('>', ' aria-current="page">')); // menu and header bar
  html = replaceOnce(html, '<html lang="en">', '<html lang="en">\n<!-- Generated from index.html by scripts/new-site-pages.mjs: edit index.html and re-run it, not this file. -->');
  fs.writeFileSync(path.join(dir, page.file), html);
}

// 404.html: the shell with a short message. It can be served at any address, so its own files are linked from the root.
{
  const message = `    <section class="sec clients" id="not-found" data-label="Not found" data-bg="#00264D" data-fg="light" data-aura="#0052A2,#000B18,#4d8fd6">
      <div class="clients__head">
        <p class="clients__tag">( 404 )</p>
        <h1 class="clients__title">Page not found</h1>
        <p class="clients__note">This page has moved or never existed.</p>
        <p class="clients__note"><a class="btn btn--solid" href="/">Back to the home page</a></p>
      </div>
    </section>`;
  let html = `${before}  <main>\n${message}\n\n${section('contact')}\n${after}`
    .replace(/<!--seo:start-->[\s\S]*?<!--seo:end-->/, '<title>Page not found | MediaGroots</title>\n  <meta name="robots" content="noindex">');
  html = replaceOnce(html, '<a class="top__logo" href="#home"', '<a class="top__logo" href="/"');
  html = replaceOnce(html, '<a href="/" aria-current="page">Home</a>', '<a href="/">Home</a>')
    .replace(/((?:href|src)="|logo\.src = ')(?=assets\/|[\w-]+\.(?:js|css)\?)/g, '$1/');
  html = replaceOnce(html, '<html lang="en">', '<html lang="en">\n<!-- Generated from index.html by scripts/new-site-pages.mjs: edit that script, not this file. -->');
  fs.writeFileSync(path.join(dir, '404.html'), html);
}

// project.html: the page of one project. The Worker fills in the project and serves it at /work/its-name (worker/render.mjs);
// on its own it is an empty shell, so it is not for search engines.
{
  const shell = `    <section class="sec project" id="project" data-label="Project" data-bg="#000B18" data-fg="light" data-aura="#0052A2,#02386E,#4d8fd6">
      <div class="project__in">
        <a class="project__back" href="/work">← All work</a>
        <h1>Our work</h1>
        <div class="project__text"></div>
        <div class="project__pages"></div>
      </div>
    </section>`;
  let html = `${before}  <main>\n${shell}\n\n${section('contact')}\n${after}`
    .replace(/<!--seo:start-->[\s\S]*?<!--seo:end-->/, '<title>Our work | MediaGroots</title>\n  <meta name="robots" content="noindex">');
  html = replaceOnce(html, '<a class="top__logo" href="#home"', '<a class="top__logo" href="/"');
  html = replaceOnce(html, '<a href="/" aria-current="page">Home</a>', '<a href="/">Home</a>')
    .replaceAll('<a href="/work">', '<a href="/work" aria-current="page">')
    .replace(/((?:href|src)="|logo\.src = ')(?=assets\/|[\w-]+\.(?:js|css)\?)/g, '$1/');
  html = replaceOnce(html, '<html lang="en">', '<html lang="en">\n<!-- Generated from index.html by scripts/new-site-pages.mjs: edit that script, not this file. -->');
  fs.writeFileSync(path.join(dir, 'project.html'), html);
}

// up.html (the admin portal) is written by hand; only its ?v= are set here.
{
  const file = path.join(dir, 'up.html');
  fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace(/"\/([\w-]+\.(?:js|css))\?v=\w+"/g, (_, f) => `"/${f}?v=${fileVersion(path.join(dir, f))}"`));
}

// robots.txt, sitemap.xml, llms.txt
const today = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(dir, 'robots.txt'), `User-agent: *\nAllow: /\n\nUser-agent: GPTBot\nAllow: /\nUser-agent: ChatGPT-User\nAllow: /\nUser-agent: PerplexityBot\nAllow: /\nUser-agent: ClaudeBot\nAllow: /\nUser-agent: Google-Extended\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
fs.writeFileSync(path.join(dir, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${Object.entries(PAGES).map(([k, p]) => `  <url><loc>${p.path ? abs(p.path) : SITE + '/'}</loc><lastmod>${today}</lastmod><changefreq>monthly</changefreq><priority>${k === 'index' ? '1.0' : k === 'services' || k === 'contact' ? '0.9' : '0.7'}</priority></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(dir, 'llms.txt'), `# MediaGroots\n\n> Digital marketing and growth studio based in Thodupuzha, Kerala, India. We serve brands in Kochi, Mumbai, Bangalore, Mysore, Delhi, Dubai and the UAE, the UK, Canada and across India.\n\n## Services\n${SERVICES.map(([n, d]) => `- ${n}: ${d}`).join('\n')}\n\n## Pages\n${Object.values(PAGES).map(p => `- [${p.name}](${p.path ? abs(p.path) : SITE + '/'}): ${p.desc.replace('{phone}', BIZ.phoneShown)}`).join('\n')}\n\n## Contact\n- Email: ${BIZ.email}\n- Phone: ${BIZ.phoneShown}\n- Instagram: ${BIZ.instagram}\n- LinkedIn: ${BIZ.linkedin}\n`);
console.log(`Wrote ${pages.length} pages, 404.html, project.html, robots.txt, sitemap.xml and llms.txt to new-site/.`);
