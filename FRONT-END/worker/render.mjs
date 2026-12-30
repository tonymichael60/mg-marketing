// Puts the saved projects and logos into the static pages. The markup matches the one in new-site/index.html.
const SITE = 'https://mediagroots.com';
const ROW_MAX = 12;   // projects in the sliding row; each one costs a phone memory in the zoom at the end of Work
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const times = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');

// The page differs from the static file, so that file's validators would let a browser keep an old version.
function finish(res, rewriter, status = 200) {
  const headers = new Headers(res.headers);
  for (const h of ['ETag', 'Last-Modified', 'Content-Length']) headers.delete(h);
  return rewriter.transform(new Response(res.body, { status, headers }));
}

export function fillPage(res, { projects, clients }) {
  if (!res.ok) return res;
  const html = { html: true }, w = new HTMLRewriter(), row = projects.slice(0, ROW_MAX);
  if (row.length) {
    // One to three projects stand side by side. More slide in a loop: two equal halves, each wider than any screen.
    const loops = row.length > 3, sets = loops ? 2 * Math.ceil(6 / row.length) : 1;
    const set = copy => `<div class="work__set"${copy ? ' aria-hidden="true"' : ''}>${row.map(p => card(p, copy)).join('')}</div>`;
    w.on('.work__track', { element(e) {
      e.setInnerContent(times(sets, i => set(i > 0)), html);
      if (loops) e.setAttribute('style', `animation-duration:${row.length * sets / 2 * 10}s`);
    } })
      .on('.work__dots', { element(e) { e.setInnerContent(times(row.length, i => `<i${i ? '' : ' class="is-on"'}></i>`), html); } })
      .on('.work__media', { element(e) { e.setInnerContent(row.map(p => `<img src="${esc(p.cover)}" alt="" loading="lazy" width="1600" height="1067">`).join(''), html); } });
  }
  if (clients.length) w.on('.logo-rows', { element(e) { e.setInnerContent(logoRows(clients), html); } });
  return finish(res, w);
}

function card(p, copy) {
  const pages = p.pages.length ? p.pages : [{ src: p.cover, w: 1600, h: 1067 }];
  // The copies leave the case study out; app.js takes it from the first card.
  const study = copy ? ' tabindex="-1" data-case' : ` data-case data-pages="${esc(JSON.stringify(pages))}" data-text="${esc(p.summary)}"`;
  return `<article class="work__card"><a href="/work/${esc(p.slug)}"${study}>`
    + `<figure class="work__img"><img src="${esc(p.cover)}" alt="${copy ? '' : `${esc(p.title)} by MediaGroots`}" loading="lazy" width="1600" height="1067"></figure><h3>${esc(p.title)} <small>View case study</small></h3></a></article>`;
}

// Three rows, each its logos over and over: half of the row (--n logos) slides past, then it starts again unseen. Phones
// use a shorter row (--pn), leaving out the logos marked is-wide.
function logoRows(clients) {
  const rows = Math.min(3, clients.length), classes = ['', ' logo-track--right', ' logo-track--slow'];
  let at = 0;
  return times(rows, r => {
    const own = clients.slice(at, at += Math.ceil((clients.length - at) / (rows - r)));
    const half = own.length * Math.ceil(10 / own.length), small = own.length * Math.ceil(5 / own.length);
    return `<div class="logo-row"><ul class="logo-track${classes[r]}" data-live style="--n:${half};--pn:${small}">${times(2 * half, i => {
      const c = own[i % own.length], copy = i >= own.length;
      return `<li${i >= 2 * small ? ' class="is-wide"' : ''}${copy ? ' aria-hidden="true"' : ''}><img src="${esc(c.logo)}" alt="${copy ? '' : `${esc(c.name)} logo`}" loading="lazy" width="${c.w}" height="${c.h}"></li>`;
    })}</ul></div>`;
  });
}

export function projectPage(res, p) {
  if (!res.ok) return res;
  const title = `${p.title} | MediaGroots`, url = `${SITE}/work/${p.slug}`, image = SITE + p.cover;
  const line = p.summary.replace(/\s+/g, ' ');
  const about = !line ? `${p.title}: a project by MediaGroots, a digital marketing and growth studio in Kerala, India.` : line.length > 160 ? `${line.slice(0, 157).replace(/\s+\S*$/, '')}…` : line;
  const meta = [['name', 'description', about], ['property', 'og:type', 'article'], ['property', 'og:site_name', 'MediaGroots'], ['property', 'og:title', title],
    ['property', 'og:description', about], ['property', 'og:url', url], ['property', 'og:image', image], ['name', 'twitter:card', 'summary_large_image']];
  const html = { html: true };
  return finish(res, new HTMLRewriter()
    .on('title', { element(e) { e.setInnerContent(title); } })
    .on('meta[name="robots"]', { element(e) {
      e.setAttribute('content', 'index, follow, max-image-preview:large');
      e.after(`<link rel="canonical" href="${url}">${meta.map(([k, n, v]) => `<meta ${k}="${n}" content="${esc(v)}">`).join('')}`, html);
    } })
    .on('#project h1', { element(e) { e.setInnerContent(p.title); } })
    .on('.project__text', { element(e) { if (p.summary) e.setInnerContent(p.summary.split(/\n\s*\n/).map(t => `<p>${esc(t)}</p>`).join(''), html); else e.remove(); } })
    .on('.project__pages', { element(e) {
      const pages = p.pages.length ? p.pages : [{ src: p.cover, w: 1600, h: 1067 }];
      e.setInnerContent(pages.map((x, i) => `<img src="${esc(x.src)}" alt="${i ? '' : `${esc(p.title)} case study`}"${i ? ' loading="lazy"' : ''} width="${x.w}" height="${x.h}">`).join(''), html);
    } }));
}

export async function sitemap(res, { projects }) {
  const xml = (await res.text()).replace('</urlset>', `${projects.map(p => `  <url><loc>${SITE}/work/${p.slug}</loc><changefreq>monthly</changefreq></url>\n`).join('')}</urlset>`);
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
