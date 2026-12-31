// MediaGroots site behaviour: section colours, side index, reveals, rotating words, and the scroll-driven
// pinned sections (services list, featured work). One rAF loop runs while the
// page scrolls; pinned sections ease towards their scroll position so motion stays smooth.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const body = document.body;

  // Progress through a pinned section: 0 when its top reaches the viewport top, 1 when its bottom does.
  const progress = el => { const r = el.getBoundingClientRect(), span = r.height - innerHeight; return span > 0 ? clamp(-r.top / span, 0, 1) : 0; };

  /* Every page shares this script; the home page has all the sections, the other pages one or two. Each
     section's behaviour below runs only when that section is on the page. */

  /* "Start a project" opens the enquiry form (index.html). Without this script the links keep working as links. */
  const enquiry = $('#enquiry');
  if (enquiry?.showModal) {
    const form = $('form', enquiry);
    const note = $('.enquiry__note', enquiry), alt = $('.enquiry__alt', enquiry);
    // Sending straight to the inbox: the server says whether it can, and Turnstile (Cloudflare's check against bots, loaded
    // only once the form is opened) gives the token it asks for. Until both are there the visitor's email app is used.
    let widget = null, asked = false, waiting = null;
    const token = () => window.turnstile.getResponse(widget) || new Promise((ok, no) => { waiting = ok; setTimeout(no, 20000, new Error('no token')); });
    const prepare = async () => {
      if (asked) return;
      asked = true;
      try {
        const { sitekey } = await (await fetch('/enquiry/send')).json();
        if (!sitekey) return;
        await new Promise((ok, no) => body.appendChild(Object.assign(document.createElement('script'), { src: 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit', onload: ok, onerror: no })));
        widget = window.turnstile.render($('.enquiry__check', enquiry), { sitekey, theme: 'dark', appearance: 'interaction-only', callback: t => { waiting?.(t); waiting = null; } });
        note.textContent = 'Email goes straight to us. WhatsApp opens with your details filled in: press send there.';
      } catch { asked = false; }
    };
    const sendMail = async f => {
      alt.disabled = true; alt.textContent = 'Sending…';
      try {
        const res = await fetch('/enquiry/send', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...Object.fromEntries(f), token: await token() }) });
        const out = await res.json();
        if (!res.ok) throw Object.assign(new Error(out.error), { shown: res.status < 500 });
        form.reset();
        note.textContent = 'Thank you. Your enquiry is sent, and we will get back to you soon.';
      } catch (e) {
        note.textContent = `${e.shown ? e.message : 'It could not be sent just now.'} You can also send it on WhatsApp.`;
      }
      note.classList.add('is-said');
      alt.disabled = false; alt.textContent = 'Send by email';
      window.turnstile.reset(widget);   // a token works once
    };
    $$('[data-enquire]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); enquiry.showModal(); prepare(); }));
    $('.enquiry__close', enquiry).addEventListener('click', () => enquiry.close());
    // The box fills the dialog, so a press that lands on the dialog itself is on the dimmed backdrop.
    enquiry.addEventListener('pointerdown', e => { if (e.target === enquiry) enquiry.close(); });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const f = new FormData(form);
      const text = `New project enquiry\nName: ${f.get('name')}\nOrganisation: ${f.get('organisation')}\nService: ${f.get('service')}\nPhone: ${f.get('phone')}\nEmail: ${f.get('email')}`;
      if (e.submitter?.value === 'email' && widget) sendMail(f);
      else if (e.submitter?.value === 'email') location.href = `mailto:${form.dataset.email}?subject=${encodeURIComponent(`Project enquiry: ${f.get('organisation')}`)}&body=${encodeURIComponent(text)}`;
      else open(`https://wa.me/${form.dataset.phone}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
    });
  }

  /* Work cards open their case study over the page. Without this script the link opens the picture itself. */
  const study = $('#case');
  if (study?.showModal) {
    const pages = $('.case__pages', study);
    // Listened for on the row, so the copies of the cards made for phones open theirs too.
    $('.work__row')?.addEventListener('click', e => {
      const a = e.target.closest('[data-case]');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      // Saved in the portal: the first card of each project has its pictures and text (worker/render.mjs). In the static page
      // they are case-name-1.jpg, -2.jpg ... Each picture is loaded as the reader gets near it.
      const own = $$('.work__set [data-pages]').find(x => x.href === a.href);
      const pics = own ? JSON.parse(own.dataset.pages) : Array.from({ length: Number(a.dataset.case) }, (_, i) => ({ src: a.href.replace(/-1\.jpg$/, `-${i + 1}.jpg`), w: 2160, h: 2400 }));
      pages.replaceChildren(...pics.map((p, i) => Object.assign(new Image(p.w, p.h), { className: 'case__page', loading: 'lazy', alt: i ? '' : $('img', own || a)?.alt || 'Case study', src: p.src })));
      if (own?.dataset.text) pages.append(Object.assign(document.createElement('p'), { className: 'case__text', textContent: own.dataset.text }));
      study.showModal(); study.scrollTop = 0;
    });
    $('.case__close', study).addEventListener('click', () => study.close());
    study.addEventListener('pointerdown', e => { if (e.target === study) study.close(); });
  }

  /* Section colours and side index */
  const sections = $$('.sec');
  // Layout ruler: the right edge of the header logo. The hero's left column starts on this line (--rule in
  // styles.css), so the headline and copy hang from the logo's edge at every width.
  const logo = $('.top__logo');
  const setRule = () => document.documentElement.style.setProperty('--rule', `${logo.getBoundingClientRect().right.toFixed(1)}px`);
  setRule(); addEventListener('resize', setRule); document.fonts?.ready.then(setRule);
  // Glass MG: a soft band of light follows the pointer across the glass while it is over the logo (.is-lit). The
  // band's centre sits 1300 units right of where its rect starts, so --gx = pointer x (in SVG units) + 1300.
  const glass = $('.hero__glass'), shine = glass?.querySelector('.glass-shine');
  if (glass && shine && !reduce) {
    const vb = glass.querySelector('svg').viewBox.baseVal;
    const aim = (e) => { const r = glass.getBoundingClientRect(); shine.style.setProperty('--gx', `${vb.x + (e.clientX - r.left) / r.width * vb.width + 1300}px`); };
    glass.addEventListener('pointerenter', (e) => {
      // Place the band under the pointer before it fades in, so it does not slide in from the left edge.
      shine.style.transition = 'none'; aim(e); shine.getBoundingClientRect(); shine.style.transition = '';
      glass.classList.add('is-lit');
    });
    glass.addEventListener('pointermove', aim);
    glass.addEventListener('pointerleave', () => glass.classList.remove('is-lit'));
  }
  // Header panel in three liquid-glass pieces (styles.css, .top__seg): whole at rest; on hover the link under the
  // pointer splits off as its own capsule and the links either side stay joined.
  const nav = $('.top__nav');
  if (nav) {
    const links = [...nav.querySelectorAll('a')];
    const [left, on, right] = ['', 'top__seg--on', ''].map((extra) => {
      const el = document.createElement('span');
      // Created hidden: a piece made visible at the left edge would show as a thin line sliding into place.
      el.className = `top__seg ${extra} is-off`.replace('  ', ' '); el.setAttribute('aria-hidden', 'true');
      nav.prepend(el); return el;
    });
    const GAP = 8;
    const place = (el, x, w) => { el.style.setProperty('--x', `${x}px`); el.style.setProperty('--w', `${Math.max(0, w)}px`); el.classList.toggle('is-off', w <= 0); };
    const rest = () => {
      const w = nav.clientWidth;
      place(left, 0, w);
      const mid = on.classList.contains('is-off') ? w / 2 : parseFloat(on.style.getPropertyValue('--x')) || w / 2;
      place(on, mid, 0); place(right, w, 0);
    };
    const split = (i) => {
      const w = nav.clientWidth, a = links[i];
      const b1 = i ? (links[i - 1].offsetLeft + links[i - 1].offsetWidth + a.offsetLeft) / 2 : 0;
      const b2 = i < links.length - 1 ? (a.offsetLeft + a.offsetWidth + links[i + 1].offsetLeft) / 2 : w;
      if (on.classList.contains('is-off')) { on.style.transition = 'none'; place(on, a.offsetLeft + a.offsetWidth / 2, 0); on.offsetWidth; on.style.transition = ''; }
      place(left, 0, i ? b1 - GAP / 2 : 0);
      place(on, i ? b1 + GAP / 2 : 0, (i < links.length - 1 ? b2 - GAP / 2 : w) - (i ? b1 + GAP / 2 : 0));
      place(right, b2 + GAP / 2, i < links.length - 1 ? w - b2 - GAP / 2 : 0);
      if (!i) place(left, 0, 0);
    };
    links.forEach((a, i) => { a.addEventListener('pointerenter', () => split(i)); a.addEventListener('focus', () => split(i)); });
    nav.addEventListener('pointerleave', rest); nav.addEventListener('focusout', (e) => { if (!nav.contains(e.relatedTarget)) rest(); });
    // On load: first a single Work-sized glass bubble pops up with the Work label inside (the other buttons hidden), then
    // that bubble spreads out both ways into the whole panel on a long, soft ease-out, and the other buttons fade
    // in as the glass reaches them. The intro timing is dropped once it ends, so hover keeps its springy curve.
    // The burst: a glass bubble and a bright ring explode out of the Work bubble at the very instant the bar starts
    // spreading, so the spread and the blast run together. The hero is revealed by the same shape (a clip-path moved
    // with the same size, place, curve and duration as the bubble), so it is uncovered exactly as the bubble's edge
    // passes, and its lines start rising at that same instant.
    function burst(r) {
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      // 1.5 times the distance to the furthest edges: an oval needs at least 1.42 (the square root of 2) to pass the page's
      // corners, so the burst covers the complete page.
      const tw = Math.max(cx, innerWidth - cx) * 2 * 1.5, th = Math.max(cy, innerHeight - cy) * 2 * 1.5;
      const homeSec = $('main .sec'), hr = homeSec ? homeSec.getBoundingClientRect() : null;
      const inset = (x, y, w, h, rad) => hr ? `inset(${y - hr.top}px ${hr.right - (x + w)}px ${hr.bottom - (y + h)}px ${x - hr.left}px round ${rad})` : '';
      const mk = cls => {
        const el = document.createElement('div');
        el.className = `nav-pop ${cls}`;
        Object.assign(el.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, borderRadius: `${r.height / 2}px` });
        body.appendChild(el); el.offsetWidth; return el;
      };
      const blob = mk(''), ring = mk('nav-pop--ring');
      if (homeSec) { homeSec.style.transition = 'none'; homeSec.style.clipPath = inset(r.left, r.top, r.width, r.height, `${r.height / 2}px`); }
      document.documentElement.classList.add('nav-burst');
      document.documentElement.classList.remove('nav-intro');
      if (homeSec) homeSec.offsetWidth;
      for (const el of [blob, ring]) {
        el.classList.add('is-on');
        Object.assign(el.style, { left: `${cx - tw / 2}px`, top: `${cy - th / 2}px`, width: `${tw}px`, height: `${th}px`, borderRadius: '50%' });
      }
      if (homeSec) { homeSec.style.transition = 'clip-path 1.15s cubic-bezier(0.1, 0.8, 0.2, 1)'; homeSec.style.clipPath = inset(cx - tw / 2, cy - th / 2, tw, th, '50%'); }
      setTimeout(() => { blob.classList.add('is-gone'); ring.classList.add('is-gone'); }, 750);
      setTimeout(() => {
        blob.remove(); ring.remove();
        if (homeSec) { homeSec.style.transition = ''; homeSec.style.clipPath = ''; }
        document.documentElement.classList.remove('nav-burst');
      }, 1400);
    }
    let intro = false;
    const workLink = links.find(a => a.getAttribute('href')?.includes('work')) || links[links.length >> 1];
    // The opening sequence is for the home page only (html.nav-intro, set in the page head); other pages just show the bar.
    if (document.documentElement.classList.contains('nav-intro') && nav.clientWidth && !reduce) {
      intro = true;
      const pad = 20, soft = 'cubic-bezier(0.25, 1, 0.3, 1)', pop = 'cubic-bezier(0.34, 1.4, 0.5, 1)';
      links.forEach(a => { a.style.transition = 'none'; a.style.opacity = '0'; });
      left.style.opacity = '0';
      // The bubble is measured once the web font has loaded (the fallback font is wider, which pushed the bubble
      // off-centre), with a cap so a slow font never holds the intro back for long.
      const fontsIn = Promise.race([document.fonts?.ready || Promise.resolve(), new Promise(r => setTimeout(r, 1200))]);
      fontsIn.then(() => {
        const mid = workLink.offsetLeft + workLink.offsetWidth / 2;
        // The "MG marketing." lockup (the MG mark and the word) sits inside the first bubble; the bubble is sized to it.
        const lock = document.createElement('span');
        lock.className = 'top__mark top__mark--word'; lock.setAttribute('aria-hidden', 'true'); lock.style.left = `${mid}px`;
        lock.innerHTML = '<svg viewBox="172 333 1589 806"><path d="M172 333H291L966 750L1642 333H1761V553L966 1042L419 712V1139L172 1002Z"/><path d="M1065 1090L1322 931V1015H1624V816H1508L1706 694H1761V1139H1065Z"/></svg><b>marketing.</b>';
        nav.appendChild(lock);
        const bw = lock.offsetWidth + pad * 2;
        // The bubble is already full size from the start (never a thin line), hidden and a little small at first.
        left.style.transition = 'none'; place(left, mid - bw / 2, bw);
        left.style.scale = '0.7'; left.offsetWidth;
        // The two hover pieces wait, hidden, at their resting spots (placed without a transition, so they never slide).
        for (const [el, x] of [[on, mid], [right, nav.clientWidth]]) { el.style.transition = 'none'; place(el, x, 0); el.offsetWidth; el.style.transition = ''; }
        // The hero needs only its glass logo (the fonts are in by now), not every picture on the page.
        const loaded = $('.hero__glass img')?.decode().catch(() => {}) ?? Promise.resolve();
        const frames = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        // 1. The bubble pops up with the lockup inside. The hold is counted from the first painted frames: a busy page
        //    (the water canvas starting up) can stall frames, and the lockup must still be seen for its full time.
        setTimeout(() => {
          left.style.transition = `scale 0.7s ${pop}, opacity 0.45s ease`;
          left.style.opacity = ''; left.style.scale = '';
          lock.classList.add('is-on');
          frames().then(() => setTimeout(() => Promise.race([loaded, new Promise(r => setTimeout(r, 2400))]).then(spread), 1500));
        }, 250);
        // 2. Once the hero's logo is ready, the lockup fades and the bubble spreads into the whole panel while the hero bursts
        //    open; every button fades in as the glass reaches it.
        function spread() {
          lock.classList.remove('is-on');
          setTimeout(() => lock.remove(), 700);
          setTimeout(() => {
            burst(left.getBoundingClientRect());
            left.style.transition = `translate 1.5s ${soft}, width 1.5s ${soft}`;
            intro = false; rest();
            links.forEach(a => {
              const far = Math.abs(a.offsetLeft + a.offsetWidth / 2 - mid) / (nav.clientWidth / 2);
              a.style.transition = `opacity 0.7s ease ${(0.15 + far * 0.45).toFixed(2)}s`; a.style.opacity = '';
            });
            setTimeout(() => { left.style.transition = ''; links.forEach(a => { a.style.transition = ''; }); }, 1700);
          }, 150);
        }
      });
    } else { rest(); document.documentElement.classList.remove('nav-intro'); }
    addEventListener('resize', () => { if (!intro) rest(); }); document.fonts?.ready.then(() => { if (!intro) rest(); });
    // Scrolling: once the page starts to scroll the bar folds into one small glass bubble with the MG mark; back at the top it
    // opens again. Pointing at the bubble (or focusing it, or pressing it) opens the bar while the pointer stays over it.
    const mini = document.createElement('button');
    mini.type = 'button'; mini.className = 'top__seg top__mini'; mini.setAttribute('aria-label', 'Open the menu');
    mini.innerHTML = '<svg viewBox="172 333 1589 806" aria-hidden="true"><path d="M172 333H291L966 750L1642 333H1761V553L966 1042L419 712V1139L172 1002Z"/><path d="M1065 1090L1322 931V1015H1624V816H1508L1706 694H1761V1139H1065Z"/></svg>';
    nav.appendChild(mini);
    let folded = false, peek = false, peekTimer = 0;
    const apply = () => nav.classList.toggle('is-mini', folded && !peek);
    const onScroll = () => {
      if (intro || document.documentElement.classList.contains('nav-intro')) return;
      const f = scrollY > (folded ? 30 : 70);
      if (f !== folded) { folded = f; if (!f) peek = false; apply(); }
    };
    const open = () => { clearTimeout(peekTimer); peek = true; apply(); };
    const close = () => { clearTimeout(peekTimer); peekTimer = setTimeout(() => { peek = false; apply(); }, 350); };
    mini.addEventListener('pointerenter', open); mini.addEventListener('focus', open); mini.addEventListener('click', open);
    nav.addEventListener('pointerenter', () => { if (peek) clearTimeout(peekTimer); });
    nav.addEventListener('pointerleave', () => { if (peek) close(); });
    nav.addEventListener('focusout', (e) => { if (peek && !nav.contains(e.relatedTarget)) close(); });
    // The bar only shows on wide screens. Checked once per frame: reading scrollY in the event forced an extra layout.
    const wide = matchMedia('(min-width: 1181px)');
    addEventListener('scroll', () => { if (wide.matches) requestAnimationFrame(onScroll); }, { passive: true }); onScroll();
  }
  const indexList = $('.index ol');
  indexList.innerHTML = sections.map((s, i) => `<li>${i + 1}<span>${s.dataset.label}</span></li>`).join('');
  const indexFill = $('.index__bar i');
  const indexItems = $$('li', indexList);
  const aura = $('.aura');
  let activeSection = -1;
  const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  // keepBg: a glide is blending the background itself.
  function setSection(i, keepBg) {
    if (i === activeSection) return;
    const s = sections[i], was = sections[activeSection];
    activeSection = i;
    // Between Work and Clients the pale scene covers the aura, so its colours change at once: fading them repainted three
    // screen-sized glows on every frame of the hand-over.
    aura.style.transition = (was === work && s === clientsSec) || (was === clientsSec && s === work) ? 'none' : '';
    body.dataset.fg = s.dataset.fg;
    body.dataset.section = s.id;
    $('.index__top').tabIndex = s.id === 'contact' ? 0 : -1;
    if (!keepBg) document.documentElement.style.backgroundColor = s.dataset.bg;
    const [a1, a2, a3] = s.dataset.aura.split(',');
    aura.style.setProperty('--a1', a1); aura.style.setProperty('--a2', a2); aura.style.setProperty('--a3', a3);
    indexItems.forEach((li, j) => li.classList.toggle('is-on', j === i));
  }


  // Menu and header links go straight to their section: a veil in that section's colour fades in, the page jumps
  // there behind it, and the veil fades away, so nothing scrolls past on the way. The back-to-top arrow
  // still glides.
  const veil = document.createElement('div');
  veil.className = 'jump-veil';
  body.appendChild(veil);
  const jump = target => {
    const y = secTop(target);
    if (reduce) { scrollTo({ top: y, behavior: 'instant' }); return; }
    veil.style.background = (target.closest('.sec') || target).dataset.bg || '#000B18';
    veil.classList.add('is-on');
    setTimeout(() => {
      stopSmooth(); cancelGlide();
      scrollTo({ top: y, behavior: 'instant' });
      frame();
      requestAnimationFrame(() => veil.classList.remove('is-on'));
    }, 260);
  };
  // Links to a section of this page: the logo, "Let's chat", "See our work". Left to the browser, the jump is lost among the
  // pinned scenes. The service names, "Back to top" and "Start a project" have their own handling.
  $$('a[href^="#"]:not([data-enquire], [data-i], .index__top)').forEach(a => a.addEventListener('click', e => {
    const target = document.getElementById(a.getAttribute('href').slice(1));
    if (!target || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    setMenu(false);
    jump(target);
  }));
  $$('.index__top').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    if (reduce) scrollTo({ top: 0, behavior: 'instant' }); else glide(0, Math.min(1600, 700 + scrollY * 0.04));
  }));

  const seg = (p, a, b) => clamp((p - a) / (b - a), 0, 1);
  const smooth = t => t * t * (3 - 2 * t);
  // True while the background is blending across a section edge (see frame()).
  let secBlend = false;

  /* End of Work: after the Latest work cards, the middle card zooms up to fill the screen while the water melts it to pale
     from the middle outward; the MG mark is pushed up from below to the middle, then on out of the top, and as it
     settles as the flat brand mark, which holds only briefly before the page moves on to Clients. Runs over the last BRAND_VH
     of the section; b runs 0..BRAND_END (the timings below were set on a 0..1 scale whose tail was a long hold). */
  const BRAND_VH = 0.95, BRAND_END = 0.68;
  const workPin = $('.work__pin'), workMedia = $('.work__media'), workCards = $('.work__cards');
  // Everything but the zooming picture fades as it zooms.
  const workSide = [$('.work__head'), $('.work__track'), $('.work__dots')].filter(Boolean);
  const workTrack = $('.work__track'), workPics = $$('.work__media img').map(im => im.getAttribute('src'));
  // At the start of the scene: stop the row, find the project card (with a picture) nearest the centre of the
  // screen, put the zooming card exactly over it with the same picture, and hide the card itself, so that card
  // is the one that grows. Undone when the page scrolls back above the scene.
  let workPick = null;
  /* Phones: the row of cards drifts sideways on its own and can be swiped at any time; it carries on shortly after the
     reader lets go. The set is there three times and the row is kept in the middle one, so it never ends either way. */
  const workRow = $('.work__row'), workDots = $$('.work__dots i'), workSet = $('.work__set');
  if (workRow && workSet) {
    const phone = matchMedia('(max-width: 760px)'), SPEED = 34, REST = 2200;   // pixels a second; pause after a swipe, ms
    let span = 0, pad = 0, pos = 0, held = false, restUntil = 0, last = 0, shown = false, raf = 0;
    const setPos = x => { pos = x; workRow.scrollLeft = x; };
    const measure = () => { span = workSet.getBoundingClientRect().width; pad = parseFloat(getComputedStyle(workPin).paddingLeft) || 0; };
    const setUp = () => {
      $$('.work__set.is-copy', workRow).forEach(s => s.remove());
      if (!phone.matches) { workRow.scrollLeft = 0; return; }
      // Two copies, or more when there are too few cards to fill the screen.
      for (let i = 0, n = Math.max(2, Math.ceil(innerWidth / workSet.getBoundingClientRect().width) + 1); i < n; i++) {
        const copy = workSet.cloneNode(true);
        copy.classList.add('is-copy');
        copy.setAttribute('aria-hidden', 'true');
        $$('a', copy).forEach(a => { a.tabIndex = -1; });
        $$('.work__img', copy).forEach(f => { f.style.visibility = ''; });
        workSet.after(copy);
      }
      measure();
      setPos(span - pad);   // the first card in line with the heading
    };
    const step = now => {
      raf = shown && phone.matches ? requestAnimationFrame(step) : 0;
      const dt = Math.min(50, now - last); last = now;
      const at = workRow.scrollLeft;
      // Not where the drift left it: the reader is swiping, or the row is still gliding from a swipe.
      if (Math.abs(at - pos) > 1.5) { pos = at; restUntil = now + REST; }
      if (held || now < restUntil - REST + 150) return;
      // Back into the middle set, by exactly one set, so nothing is seen to move.
      if (pos >= span * 2 - pad) setPos(pos - span); else if (pos < span - pad) setPos(pos + span);
      if (!reduce && now >= restUntil && !workPick && !$('dialog[open]')) setPos(pos + SPEED * dt / 1000);
    };
    const hold = v => () => { held = v; restUntil = performance.now() + REST; };
    workRow.addEventListener('touchstart', hold(true), { passive: true });
    ['touchend', 'touchcancel'].forEach(t => workRow.addEventListener(t, hold(false), { passive: true }));
    // The dots follow the card at the front.
    workRow.addEventListener('scroll', () => {
      if (!span) return;
      const n = workDots.length, i = Math.round((workRow.scrollLeft + pad) / (span / n)) % n;
      workDots.forEach((d, k) => d.classList.toggle('is-on', k === i));
    }, { passive: true });
    new IntersectionObserver(([e]) => {
      shown = e.isIntersecting;
      if (shown && !raf) { last = performance.now(); raf = requestAnimationFrame(step); }
    }).observe(workRow);
    phone.addEventListener('change', () => { setUp(); if (shown && !raf) raf = requestAnimationFrame(step); });
    let w = innerWidth;
    addEventListener('resize', () => { if (innerWidth === w || !phone.matches) return; w = innerWidth; const k = (pos + pad) / span; measure(); setPos(k * span - pad); });
    setUp();
  }
  function pickWorkCard() {
    const box = workCards.getBoundingClientRect(), mid = innerWidth / 2;
    let best = null, bestD = Infinity;
    for (const fig of $$('.work__card .work__img', workCards)) {
      const im = $('img', fig), r = fig.getBoundingClientRect();
      if (!im || r.right < 0 || r.left > innerWidth) continue;
      const d = Math.abs(r.left + r.width / 2 - mid);
      if (d < bestD) { bestD = d; best = { fig, r, i: workPics.indexOf(im.getAttribute('src')) }; }
    }
    if (!best || best.i < 0) return null;
    workTrack.style.animationPlayState = 'paused';
    workMedia.style.left = `${(best.r.left - box.left).toFixed(1)}px`;
    workMedia.style.top = `${(best.r.top - box.top).toFixed(1)}px`;
    workMedia.style.visibility = 'visible';
    $$('img', workMedia).forEach((im, k) => im.classList.toggle('is-on', k === best.i));
    window.mgWater?.show(best.i, true);
    best.fig.style.visibility = 'hidden';
    return best;
  }
  function dropWorkCard() {
    workPick.fig.style.visibility = '';
    workTrack.style.animationPlayState = '';
    workMedia.style.visibility = '';
    workPick = null;
  }
  const wbPale = $('.wb-pale');
  // Where the zooming card sits before it moves: measured once per scene, as its screen is pinned until the scene is over.
  let mediaShift = [0, 0], mediaAt = null;
  addEventListener('resize', () => { mediaAt = null; });
  function brandFrame() {
    if (!work) return false;
    const vw = sizedW, vh = stageH, r = secRect(work), len = BRAND_VH * vh;
    const b = clamp((-r.top - (r.bottom - r.top - vh - len)) / len, 0, 1) * BRAND_END;
    const zoomOn = b > 0;
    if (zoomOn && !workPick) { mediaShift = [0, 0]; workMedia.style.transform = ''; workPick = pickWorkCard(); mediaAt = null; }
    else if (!zoomOn && workPick) dropWorkCard();
    // The card's untransformed centre: its on-screen centre less the shift applied last frame.
    if (!mediaAt) {
      const m = workMedia.getBoundingClientRect();
      mediaAt = { w: workMedia.offsetWidth, h: workMedia.offsetHeight, cx: m.left + m.width / 2 - mediaShift[0], cy: m.top + m.height / 2 - mediaShift[1] };
    }
    const { w, h, cx, cy } = mediaAt;
    // On an upright screen the card reaches the sides long before the top and bottom, so it zooms sooner: the screen
    // is covered before the water turns pale (a dark strip showed along the bottom).
    const zoomEnd = vh > vw ? 0.35 : 0.47;
    const z = smooth(seg(b, 0, zoomEnd)), s = 1 + (Math.max(vw / w, vh / h) * 1.04 - 1) * z;
    mediaShift = [(vw / 2 - cx) * z, (vh / 2 - cy) * z];
    workMedia.style.transform = z ? `translate(${mediaShift[0].toFixed(1)}px, ${mediaShift[1].toFixed(1)}px) scale(${s.toFixed(4)})` : '';
    // Corners square off as it grows, and the phone card row stops clipping it.
    workMedia.style.borderRadius = z ? `${(16 * (1 - z) / s).toFixed(2)}px` : '';
    // The zooming card sits exactly over the chosen card, so it shows at full strength straight away while the rest
    // of the row fades.
    workMedia.style.opacity = z && workPick ? '1' : '';
    workSide.forEach(el => { el.style.opacity = z ? 1 - seg(b, 0, 0.19) : ''; });
    window.mgWater?.melt(seg(b, 0.22, 0.56), smooth(seg(b, 0, 0.25)));
    // The MG mark is revealed by the water (water.js): its outline appears over the picture as the melt starts and
    // the flood fills it in blue; it holds on the pale water, then fades as the closing line pops up. Without
    // WebGL the pale page layer and the line show on their own.
    const gl = workMedia.classList.contains('is-drawn');
    // The outline fades out smoothly as the flood completes the mark; then the glow eases into the final flat
    // brand-blue mark with its soft shadow, which holds.
    const leave = clamp(1 - r.bottom / vh, 0, 1), small = vw <= 760, fade = 1 - smooth(seg(leave, 0.05, small ? 0.62 : 0.75));
    // Phones: the mark fades with its screen instead of being redrawn fainter each frame.
    window.mgWater?.freeze(small && leave > 0);
    window.mgWater?.brand(smooth(seg(b, 0.125, 0.31)) * (small ? 1 : 1 - smooth(seg(leave, 0, 0.45))), smooth(seg(b, 0.44, 0.59)), smooth(seg(b, 0.56, 0.72)));
    // Until then (or without WebGL) the pale layer comes in as the header turns dark, so the screen is never black.
    wbPale.style.opacity = gl ? 0 : seg(b, 0.22, 0.34);
    // Leaving the section: the pale stage stays where it is (pinned, see styles.css) and fades out while Clients
    // fades in over the same screen, so the two scenes cross-dissolve with no moving edge and no empty frames.
    workPin.style.opacity = leave > 0 ? fade.toFixed(3) : '';
    // Dark header only while the pale scene is the stronger of the two.
    return r.top <= vh * 0.5 && b >= 0.31 && fade > 0.5;
  }


  /* FAQ: answers open and close with a smooth height animation (and the text fades and rises in) instead of
     snapping. A click during an animation reverses it from where it is. */
  for (const d of $$('.faq details')) {
    const sum = $('summary', d), ans = $('p', d);
    let anim = null;
    sum.addEventListener('click', e => {
      if (reduce) return;
      e.preventDefault();
      const from = d.offsetHeight, opening = !d.open || d.classList.contains('is-closing');
      anim?.cancel();
      d.style.overflow = 'hidden';
      if (opening) { d.open = true; d.classList.remove('is-closing'); }
      // Natural height when open, or the summary-only height when closed (padding is the same either way).
      const pad = parseFloat(getComputedStyle(d).paddingTop) + parseFloat(getComputedStyle(d).paddingBottom);
      const to = opening ? d.offsetHeight : sum.offsetHeight + pad;
      if (!opening) d.classList.add('is-closing');
      anim = d.animate({ height: [`${from}px`, `${to}px`] }, { duration: 500, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
      ans.animate(opening ? { opacity: [0, 1], transform: ['translateY(-8px)', 'none'] } : { opacity: [1, 0], transform: ['none', 'translateY(-6px)'] }, { duration: opening ? 450 : 250, easing: 'ease-out', fill: 'forwards' });
      anim.onfinish = () => { if (!opening) { d.open = false; d.classList.remove('is-closing'); } d.style.overflow = ''; anim = null; };
    });
  }

  /* Looping animations (logo rows, tickers, the crew) run only in sections on or near the screen: a browser keeps
     working on the ones out of view, which kept a phone busy even while the page was just sitting there. */
  const awake = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('is-asleep', !e.isIntersecting)), { rootMargin: '60% 0px' });
  // Clients on Home is pinned under the end of Work, so frame() wakes it instead.
  sections.forEach(s => { if (!s.matches('.work + .clients')) awake.observe(s); });

  /* Rotating words */
  for (const r of $$('.rotator')) {
    const words = r.dataset.words.split('|');
    let k = 0;
    if (reduce) continue;
    setInterval(() => {
      r.classList.remove('is-swap'); void r.offsetWidth; r.classList.add('is-swap');
      setTimeout(() => { k = (k + 1) % words.length; r.textContent = words[k]; }, 420);
    }, 2600);
  }

  /* Menu */
  const menuBtn = $('.top__menu'), menu = $('#menu');
  const setMenu = open => { menu.hidden = !open; menuBtn.setAttribute('aria-expanded', open); menuBtn.lastChild.textContent = open ? 'Close' : 'Menu'; };
  menuBtn.addEventListener('click', () => setMenu(menu.hidden));
  $$('a', menu).forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); menuBtn.focus(); } });

  /* Pinned sections */
  const svc = $('.services'), svcItems = $$('.services__list li'), svcLinks = $$('.svc-index a'), svcRail = $('.svc-index__rail'), svcCount = $('.svc-index__count'), svcDescs = $$('.svc-desc'), svcNote = $('.services__note'), svcPin = $('.services__pin');
  // A name in the service index scrolls the page to the point where that service sits in the centre.
  svcLinks.forEach((l, i) => l.addEventListener('click', e => {
    e.preventDefault();
    const top = svc.getBoundingClientRect().top + scrollY, span = svc.offsetHeight - stageH - svcTail;
    scrollTo({ top: top + span * i / (svcItems.length - 1), behavior: reduce ? 'auto' : 'smooth' });
  }));
  const work = $('.work');
  // Clients follows Work: its content is held in place and fades in over the end of Work's pale scene.
  const clientsInner = work?.nextElementSibling?.id === 'clients' ? $('.clients__inner') : null;

  /* Scrolling is normal everywhere; the pinned sections (Services, Work) are
     sticky and play with the scroll. glide() is an eased scroll used by the nav links and the client names; it
     blends the background colour by its own progress, so colour moves with the content. */
  // stageH: the pinned screens' height (100vh). Unlike innerHeight it does not change when a phone's address bar slides
  // in or out, which made the scenes jump mid-scroll.
  const stage = workPin || svcPin;
  let stageH = stage?.offsetHeight || innerHeight;
  // hold: how much scrolling Work and the next section share (styles.css). secRect stretches it to a full screen, so the
  // hand-over plays the same whatever its length.
  const clientsSec = clientsInner?.closest('.sec');
  const readHold = () => (clientsSec && -parseFloat(getComputedStyle(clientsSec).scrollMarginTop)) || stageH;
  let hold = readHold();
  // Where a section starts and ends as seen by the reader. Work and Clients overlap by a pinned screen (styles.css).
  // frame() measures all sections once, before it changes anything, and works from that.
  let boxes = null;
  const box = sec => boxes?.get(sec) || sec.getBoundingClientRect();
  const secRect = sec => {
    const r = box(sec);
    let { top, bottom } = r;
    if (sec === clientsSec) { top += hold; if (top > 0) top *= stageH / hold; }
    if (sec === work) { bottom -= hold; if (bottom < stageH) bottom = stageH - (stageH - bottom) * stageH / hold; }
    return { top, bottom };
  };
  const secTop = sec => sec.getBoundingClientRect().top + scrollY + (sec === clientsSec ? hold : 0);
  let gliding = null;
  // Sine in-out: starts moving at once and lands softly (cubic waited too long before moving).
  const easeInOut = t => (1 - Math.cos(Math.PI * t)) / 2;
  function glide(target, duration) {
    stopSmooth();
    const from = scrollY, start = performance.now();
    const dest = sections.reduce((d, s, i) => (target + innerHeight / 2 >= secTop(s) ? i : d), 0);
    const html = document.documentElement, fromSec = sections[activeSection] || sections[0], toSec = sections[dest] || fromSec;
    const c0 = hexRgb(fromSec.dataset.bg), c1 = hexRgb(toSec.dataset.bg);
    html.style.transition = 'none';
    if (dest >= 0) setSection(dest, true);
    // Content of the destination starts revealing as the glide starts, so it settles together with the scroll
    // instead of fading in after the page has stopped.
    if (dest >= 0) $$('[data-reveal]', sections[dest]).forEach(el => el.classList.add('is-in'));
    const token = gliding = { dest, dir: Math.sign(target - from) };
    const step = now => {
      if (gliding !== token) return;
      const k = Math.min(1, (now - start) / duration), e = easeInOut(k);
      scrollTo({ top: from + (target - from) * e, behavior: 'instant' });
      html.style.backgroundColor = `rgb(${c0.map((v, i) => Math.round(v + (c1[i] - v) * e)).join(',')})`;
      // Update the pinned animations in this same frame, so they never trail the scroll by a frame.
      frame();
      if (k < 1) requestAnimationFrame(step);
      else { gliding = null; html.style.transition = ''; frame(); }
    };
    requestAnimationFrame(step);
  }
  // Stops a glide where it is (scrolling the other way during it); the section state and colour are then worked
  // out afresh from the current position, fading from the part-blended colour.
  function cancelGlide() {
    if (!gliding) return;
    gliding = null;
    document.documentElement.style.transition = '';
    activeSection = -1;
    frame();
  }

  /* Smooth wheel: a mouse wheel moves the page in ~100px jumps, which made the big type jump. Wheel scrolling
     instead sets a target and the page eases towards it each frame (as on fromanother.love). Trackpads send
     small steps, so they feel the same as before. */
  let smoothTarget = null;
  const maxY = () => document.documentElement.scrollHeight - innerHeight;
  function smoothTo(y) {
    const start = smoothTarget === null;
    smoothTarget = clamp(y, 0, maxY());
    if (start) requestAnimationFrame(smoothFrame);
  }
  // Time-based easing: the page covers the same share of the distance per millisecond at 60Hz and at 120Hz, so
  // the glide feels the same on every screen and never stutters when a frame is dropped.
  let smoothLast = 0;
  function smoothFrame(now) {
    if (smoothTarget === null) return;
    const dt = smoothLast ? Math.min(64, now - smoothLast) : 16.7;
    smoothLast = now;
    const d = smoothTarget - scrollY;
    // Steps under a pixel don't move the page, so the last pixels move at least 1px; within 1px it lands exactly.
    if (Math.abs(d) <= 1) { scrollTo({ top: smoothTarget, behavior: 'instant' }); smoothTarget = null; smoothLast = 0; frame(); return; }
    // 0.075 a frame: a soft, long glide, so every section moves with the same buttery feel as the eased Services list.
    const k = 1 - Math.pow(1 - 0.075, dt / 16.7), before = scrollY;
    scrollTo({ top: scrollY + (Math.abs(d * k) < 1 ? Math.sign(d) : d * k), behavior: 'instant' });
    // The page could not move (end of page, or held by something else): let go instead of pulling at it forever.
    if (scrollY === before) { smoothTarget = null; smoothLast = 0; frame(); return; }
    frame();
    requestAnimationFrame(smoothFrame);
  }
  const stopSmooth = () => { smoothTarget = null; smoothLast = 0; };
  // One continuous scroll through the whole page: no stops at section ends and no automatic jumps into the
  // next section. Every pinned scene plays straight from the scroll position.
  addEventListener('wheel', e => {
    if (e.ctrlKey || Math.abs(e.deltaY) < 1 || !menu.hidden || $('dialog[open]')) return;
    const dir = Math.sign(e.deltaY);
    // Scrolling the other way during a glide (back-to-top, client names) takes over straight away.
    if (gliding && dir !== gliding.dir) cancelGlide();
    if (gliding) { e.preventDefault(); return; }
    if (reduce) return;
    e.preventDefault();
    const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
    smoothTo((smoothTarget ?? scrollY) + dy);
  }, { passive: false });
  let svcSeen, svcHalf = null, svcRooms = [], svcRoomMax = 0, svcTail = 0, svcFit = { mid: 0, radius: 0, seen: 2 };
  let sizedW = innerWidth;
  addEventListener('resize', () => {
    const h = stage?.offsetHeight || innerHeight;
    if (h !== stageH || innerWidth !== sizedW) svcHalf = null;
    stageH = h; sizedW = innerWidth; hold = readHold();
  });
  const eased = { svc: 0 };
  const ease = (key, target, k = 0.14) => { eased[key] = reduce ? target : eased[key] + (target - eased[key]) * k; if (Math.abs(target - eased[key]) < 0.001) eased[key] = target; return eased[key] !== target; };


  function frame() {
    ticking = false;
    let again = false;
    boxes = new Map(sections.map(s => [s, s.getBoundingClientRect()]));

    // Page progress: the line beside the index fills from top to bottom as the page is read, full at the end.
    const maxScroll = document.documentElement.scrollHeight - innerHeight;
    indexFill.style.transform = `scaleY(${maxScroll > 0 ? clamp(scrollY / maxScroll, 0, 1).toFixed(4) : 0})`;

    // Active section: the one under the middle of the screen.
    const mid = innerHeight * 0.5;
    if (!gliding) sections.forEach((s, i) => { const r = secRect(s); if (r.top <= mid && r.bottom > mid && !(s.style.opacity && +s.style.opacity < 0.5)) setSection(i); });

    // Reveals
    // At the very end of the page everything shows: what sits lowest there can come no further up the screen.
    const hiddenYet = $$('[data-reveal]:not(.is-in)'), atEnd = hiddenYet.length && scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
    for (const el of hiddenYet) if (atEnd || el.getBoundingClientRect().top < innerHeight * 0.88) el.classList.add('is-in');


  // Services: only while it is near the screen, plus one last pass on the way out.
  const svcBox = svc && box(svc), svcNear = svc && svcBox.top < stageH * 1.5 && svcBox.bottom > -stageH * 0.5;
  if (svc && (svcNear || svcSeen !== false)) {
      svcSeen = svcNear;
      // Services: the list slides up; names that have passed fade out quickly above, the centred discipline is full strength and lit in the index, whose rail and counter follow.
      // Services track the scroll closely (light smoothing only), so the list never trails behind the page.
      // svcTail: how far Work overlaps the end of Services (its negative top margin); the list reaches its last
      // name that much earlier, so Work rises into the empty space under it instead of over the names.
      if (!svcHalf) svcTail = work ? Math.max(0, -parseFloat(getComputedStyle(work).marginTop) || 0) : 0;
      const svcSpan = svcBox.height - stageH - svcTail;
      const svcP = svcSpan > 0 ? clamp(-svcBox.top / svcSpan, 0, 1) : 0;
      // Phones: each service holds in place and changes quickly to the next. Moving evenly, half the scroll was spent
      // between two services with no description showing.
      const phone = sizedW <= 760, tall = phone && stageH > 700, at = svcP * (svcItems.length - 1), whole = Math.floor(at);
      again = (phone ? ease('svc', whole + smooth(seg(at - whole, 0.25, 0.75)), 0.25) : ease('svc', at, 1)) || again;
      if (svcNote) svcNote.style.opacity = String(clamp((1 - svcP) * 8, 0, 1));
      // As Latest work rises over it, the Services stage fades and lifts away, so its heading never shows through
      // behind the cards (Work overlaps the end of Services).
      const rise = work ? 1 - box(work).top / stageH : 0, wIn = smooth(seg(rise, tall ? 0.35 : 0.1, tall ? 0.8 : 0.55));
      svcPin.style.opacity = wIn ? (1 - wIn).toFixed(3) : '';
      svcPin.style.translate = wIn ? `0 ${(-60 * wIn).toFixed(1)}px` : '';
      // Item heights are measured once (and again after a resize), never while the items are being moved.
      // svcRooms: the space opened under a centred name for its description (its height plus a gap). Phones use each
      // service's own; wider screens use the tallest for all.
      if (!svcHalf) {
        svcHalf = svcItems.map(li => li.offsetHeight / 2); svcRooms = svcItems.map((li, i) => (svcDescs[i] ? svcDescs[i].offsetHeight + 40 : 0)); svcRoomMax = Math.max(...svcRooms);
        // Centre the list across the stage: the widest name sits in the middle, the others share its left edge.
        const stage = svcItems[0].parentElement.parentElement;
        stage.style.setProperty('--svc-x', `${Math.max(0, (stage.clientWidth - Math.max(...svcItems.map(li => li.offsetWidth))) / 2).toFixed(0)}px`);
        // Phones: the drum fills the screen between the counter and the closing note, whatever the phone's height.
        // mid: how far the middle of that space is from where the list hangs; radius: the drum's size.
        const pinTop = svcPin.getBoundingClientRect().top, top = svcCount.getBoundingClientRect().bottom - pinTop, bottom = svcNote.getBoundingClientRect().top - pinTop;
        const room = (bottom - top - svcRoomMax) / 2 - 12;
        svcFit = { mid: (top + bottom) / 2 - (stage.getBoundingClientRect().top - pinTop + stage.offsetHeight / 2), radius: clamp(room, 120, 260), seen: room > 150 ? 3 : room > 80 ? 2 : 1 };
      }
      let svcActive = 0;
      const lo = Math.floor(eased.svc), hi = Math.min(lo + 1, svcItems.length - 1);
      const svcRoom = phone ? svcRooms[lo] + (svcRooms[hi] - svcRooms[lo]) * (eased.svc - lo) : svcRoomMax;
      const lift = phone ? svcFit.mid : 0;
      // Roll: the names sit on a drum turning about a horizontal axis. The centred name faces the screen; the
      // others curve back and tilt away above and below it, like type printed on a rolling cylinder.
      // Phones: the drum is as tall as the screen allows, and it goes round: the last names show above the first one and
      // the first ones below the last, so neither end of the list leaves half the screen empty.
      const ROLL = phone ? 0.38 : 0.42, radius = phone ? svcFit.radius : Math.min(120, sizedW * 0.075) / Math.sin(ROLL);
      const n = svcItems.length, seen = phone ? svcFit.seen : 2;
      // Phones: the names under the last service clear the way first as Latest work rises into their place.
      const under = phone ? 1 - smooth(seg(rise, 0.02, 0.22)) : 1;
      svcItems.forEach((li, i) => {
        const d = phone ? ((i - eased.svc + n * 1.5) % n) - n / 2 : i - eased.svc, a = Math.abs(d), th = clamp(d * ROLL, -1.45, 1.45);
        // Names below the centre move down by up to svcRoom (the description's space); the whole group rises by
        // half of it to stay centred.
        const y = radius * Math.sin(th) + svcRoom * clamp(d, 0, 1) - svcRoom / 2 + lift, z = radius * (Math.cos(th) - 1);
        li.style.transform = `translate3d(0, ${(y - svcHalf[i]).toFixed(1)}px, ${z.toFixed(1)}px) rotateX(${(-th * 57.2958).toFixed(2)}deg)`;
        const desc = svcDescs[i];
        if (desc) {
          desc.style.transform = `translate3d(0, ${(y + svcHalf[i] + 18).toFixed(1)}px, 0)`;
          desc.style.opacity = String(clamp(1 - a * 2.5, 0, 1));
        }
        // Names more than two places away (three on a tall phone, one on a very short one) fade out before they reach the stage's edge.
        li.style.opacity = String((Math.pow(clamp(Math.cos(th), 0, 1), 1.6) * (1 - Math.min(a, 1) * 0.4) * (1 - smooth(seg(a, seen, seen + 0.9))) * (d > 0.5 ? under : 1)).toFixed(3));
        if (a < 0.5) svcActive = i;
      });
      svcLinks.forEach((l, i) => l.classList.toggle('is-on', i === svcActive));
      svcRail?.style.setProperty('--sr', (eased.svc / (svcItems.length - 1)).toFixed(3));
      // Written only when it changes: new text means a new layout, even if it reads the same.
      const count = `${String(svcActive + 1).padStart(2, '0')} / ${String(svcItems.length).padStart(2, '0')}`;
      if (svcCount && svcCount.textContent !== count) svcCount.textContent = count;
  }


  // Section edges: while a section rises over the screen (its top from the bottom edge to the top), the page
  // background follows the scroll from the previous section's colour to its own, so no edge ever switches
  // colour at once or fades after the page has stopped.
  if (!gliding) {
    const html = document.documentElement;
    let mix = null;
    for (let i = 1; i < sections.length && !mix; i++) {
      const top = secRect(sections[i]).top;
      if (top > 0 && top < stageH) {
        const t = 1 - top / stageH, e = t * t * (3 - 2 * t), c0 = hexRgb((sections[i - 1] === work ? sections[i] : sections[i - 1]).dataset.bg), c1 = hexRgb(sections[i].dataset.bg);
        mix = `rgb(${c0.map((v, j) => Math.round(v + (c1[j] - v) * e)).join(',')})`;
      }
    }
    if (mix) { html.style.transition = 'none'; html.style.backgroundColor = mix; secBlend = true; }
    else if (secBlend) {
      // Out of the hand-over: give the background back to the section colour. It is already equal, or (scrolling up from
      // Clients into Work) hidden behind the pale scene, so it is applied at once, before the 1s fade is switched back on:
      // that fade repainted the whole screen on every frame of the way up.
      html.style.backgroundColor = sections[activeSection]?.dataset.bg || ''; void getComputedStyle(html).backgroundColor;
      html.style.transition = ''; secBlend = false;
    }
  }

    // While Clients rises over the screen its content is pinned where it will settle and fades in as Work's pale
    // scene fades out (see brandFrame), so the two cross-dissolve instead of Clients sliding up behind it.
    if (clientsInner) {
      const sec = clientsSec, r = secRect(sec), early = sizedW <= 760;
      // Phones: it starts earlier, so there is no empty moment between the mark fading and Clients showing.
      const cIn = smooth(seg(1 - r.top / stageH, early ? 0.16 : 0.3, early ? 0.7 : 0.85));
      clientsInner.style.transform = cIn < 1 ? `translate3d(0, ${(40 * (1 - cIn)).toFixed(1)}px, 0)` : '';
      // Painted (but not visible yet) while Work's cards are still on screen; painting it all as the fade began was a hitch.
      const soon = box(sec).top < stageH * 1.3;
      clientsInner.style.opacity = cIn < 1 ? Math.max(cIn, 0.001).toFixed(3) : '';
      clientsInner.style.visibility = cIn || soon ? '' : 'hidden';
      clientsInner.style.pointerEvents = cIn < 0.5 ? 'none' : '';
      sec.classList.toggle('is-asleep', r.top > stageH * 0.75 || r.bottom < -stageH * 0.25);
    }

    // The header text is dark while a pale scene (end of Work, systems list) covers the middle of the screen
    // (also while gliding out of it, when the next section is already active), and back to the active
    // section's own colour once it has gone.
    const pale = brandFrame();
    const want = pale ? 'dark' : sections[activeSection]?.dataset.fg;
    if (want && body.dataset.fg !== want) body.dataset.fg = want;


    boxes = null;
    if (again) request();
  }
  let ticking = false;
  // A glide or a smooth wheel already calls frame() itself on every step, so its scroll events do not add a second one.
  const request = () => { if (!ticking && !gliding && smoothTarget === null) { ticking = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', request, { passive: true });
  // Idle: 1.5s without scrolling turns on the progress line's drip animation; any scroll turns it off.
  let idleTimer = 0;
  // All drips (the progress line's) are put on one shared start time, so they pulse
  // together instead of each running on its own beat.
  const syncDrips = () => requestAnimationFrame(() => {
    const drips = document.getAnimations().filter(a => a.animationName === 'drip');
    const t0 = Math.min(...drips.map(a => a.startTime ?? Infinity));
    if (Number.isFinite(t0)) drips.forEach(a => { a.startTime = t0; });
  });
  const rest = () => { body.classList.remove('is-idle'); clearTimeout(idleTimer); idleTimer = setTimeout(() => { body.classList.add('is-idle'); syncDrips(); }, 1500); };
  addEventListener('scroll', rest, { passive: true });
  rest();
  addEventListener('resize', request);
  frame();
})();
