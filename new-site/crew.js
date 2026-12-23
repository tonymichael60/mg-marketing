// The office crew on the footer line of Contact: ten stick-figure characters (round white head, thin
// stick limbs, roomy clothes, sneakers) drawn as inline SVG. Each walks to a spot on the line, stops to do its job
// for a few seconds (types on a laptop, sips coffee, takes a call, carries a box...), then walks somewhere else.
// Three of them stay at work spots instead: two type at standing desks with monitors, one draws a growth chart on a
// whiteboard. The walkers pass in front of the spots.
// Walking runs only while Contact is on screen; with reduced motion they stand still, spread along the line.
(() => {
  const host = document.querySelector('.crew');
  if (!host) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const INK = '#0b1a2b';

  // hair, top colour and cut, bottom colour, shorts or trousers, what they hold, what they do when they stop.
  const CREW = [
    { hair: 'spiky', top: '#111a24', cut: 'tee', bottom: '#4a78ad', shorts: true, prop: 'laptop', job: 'type' },
    { hair: 'cap', top: '#0052A2', cut: 'hoodie', bottom: '#1d2733', prop: 'mug', job: 'sip' },
    { hair: 'bun', top: '#f4f6f9', cut: 'shirt', tie: '#0052A2', bottom: '#2b3a4f', prop: 'clipboard', job: 'note' },
    { hair: 'curly', top: '#e8a33d', cut: 'tee', bottom: '#4a78ad', shorts: true, prop: 'phone', job: 'call' },
    { hair: 'pony', top: '#4d8fd6', cut: 'tee', bottom: '#111a24', prop: 'papers', job: 'read' },
    { hair: 'beanie', top: '#2f855a', cut: 'sweater', bottom: '#c9b48a', prop: 'box', job: 'carry' },
    { hair: 'fringe', top: '#d64545', cut: 'tee', bottom: '#4a78ad', shorts: true, prop: 'tablet', job: 'type' },
    { hair: 'bald', glasses: true, top: '#1b2a3d', cut: 'blazer', bottom: '#1b2a3d', prop: 'mug', job: 'sip' },
    { hair: 'long', top: '#9cc4ef', cut: 'tee', bottom: '#2b3a4f', prop: 'plant', job: 'carry' },
    { hair: 'phones', top: '#111a24', cut: 'hoodie', bottom: '#4a78ad', shorts: true, prop: 'none', job: 'wave' },
  ];

  // Work spots: where along the line (0..1), and which crew member (by index in CREW) works there.
  const STATIONS = [{ kind: 'desk', at: 0.1, who: 0 }, { kind: 'board', at: 0.46, who: 2 }, { kind: 'desk', at: 0.8, who: 6 }];
  // Drawn in figure units (a figure is 76 wide, its feet on y=124). Desk: worktop at waist height, monitor with a
  // live bar chart and blinking cursor, keyboard at the front edge, a mug. Board: whiteboard on legs with a growth
  // line that draws itself in blue marker.
  const stationSvg = {
    desk: { w: 76, svg: `<svg viewBox="0 -8 76 134" aria-hidden="true">
      <ellipse cx="38" cy="124" rx="34" ry="2.5" fill="rgba(0,23,45,0.12)"/>
      <path d="M8 84v40M68 84v40M8 110h60" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>
      <rect x="2" y="80" width="72" height="5" rx="1.5" fill="#c99a5b" stroke="${INK}" stroke-width="1.8"/>
      <path d="M45 72v8M38 80h14" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>
      <rect x="26" y="46" width="38" height="26" rx="2.5" fill="#1b2a3d" stroke="${INK}" stroke-width="1.8"/>
      <rect x="29" y="49" width="32" height="20" rx="1" fill="#4d8fd6"/>
      <g fill="#fff"><rect class="crew__bar" x="33" y="59" width="4" height="10"/><rect class="crew__bar" x="39" y="55" width="4" height="14" style="animation-delay:-0.8s"/><rect class="crew__bar" x="45" y="52" width="4" height="17" style="animation-delay:-1.6s"/></g>
      <rect class="crew__cursor" x="52" y="62" width="5" height="1.6" fill="#fff"/>
      <rect x="6" y="76.5" width="22" height="3.5" rx="1" fill="#e6ebf2" stroke="${INK}" stroke-width="1.2"/>
      <g transform="translate(64 71)"><rect x="0" y="0" width="7" height="9" rx="1.2" fill="#fff" stroke="${INK}" stroke-width="1.4"/><path d="M7 2.5h2a2 2 0 0 1 0 4H7" fill="none" stroke="${INK}" stroke-width="1.4"/></g>
    </svg>` },
    board: { w: 80, svg: `<svg viewBox="0 -8 80 134" aria-hidden="true">
      <ellipse cx="40" cy="124" rx="34" ry="2.5" fill="rgba(0,23,45,0.12)"/>
      <path d="M16 82l-7 42M64 82l7 42" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>
      <rect x="4" y="28" width="72" height="54" rx="2" fill="#fff" stroke="${INK}" stroke-width="2.2"/>
      <path d="M10 84h60" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M14 36v38h54" fill="none" stroke="#9aa9bb" stroke-width="1.4"/>
      <path d="M20 40h14M20 44h9" stroke="#9aa9bb" stroke-width="1.4" stroke-linecap="round"/>
      <path class="crew__chart" d="M16 70l12-8 9 4 12-13 13-12" fill="none" stroke="#0052A2" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M55 40l8-0.6-1.4 8" fill="none" stroke="#0052A2" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>` },
  };

  const hairSvg = {
    spiky: `<path d="M27 8c-2-6 0-9 0-9M32 7c0-6 3-9 3-9M37 8c2-5 5-6 5-6" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>`,
    cap: `<path d="M15 21a17 17 0 0 1 34 0z" fill="#0052A2" stroke="${INK}" stroke-width="2"/><path d="M45 20h11" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`,
    bun: `<path d="M16 20a16 15 0 0 1 32 0c-6-4-26-4-32 0z" fill="#3b2a1f" stroke="${INK}" stroke-width="1.6"/><circle cx="32" cy="5" r="5.5" fill="#3b2a1f" stroke="${INK}" stroke-width="1.6"/>`,
    curly: `<g fill="#1f1a17" stroke="${INK}" stroke-width="1.2"><circle cx="20" cy="13" r="5"/><circle cx="27" cy="8" r="5.5"/><circle cx="35" cy="7.5" r="5.5"/><circle cx="43" cy="12" r="5"/><circle cx="16" cy="20" r="4"/><circle cx="47" cy="19" r="4"/></g>`,
    pony: `<path d="M16 22a16 16 0 0 1 32-2c-8-2-20-1-32 2z" fill="#7a4a2a" stroke="${INK}" stroke-width="1.6"/><path d="M47 18c8 4 9 14 5 20" fill="none" stroke="#7a4a2a" stroke-width="5" stroke-linecap="round"/>`,
    beanie: `<path d="M15 19a17 15 0 0 1 34 0z" fill="#2f855a" stroke="${INK}" stroke-width="2"/><path d="M14 19h36" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><circle cx="32" cy="3" r="3.5" fill="#2f855a" stroke="${INK}" stroke-width="1.6"/>`,
    fringe: `<path d="M15 22c0-12 8-17 17-17s17 5 17 17c-5-6-13-8-34 0z" fill="#16120f" stroke="${INK}" stroke-width="1.6"/>`,
    bald: `<path d="M24 9c3-2 6-2 9-1" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`,
    long: `<path d="M15 26c-2-14 6-21 17-21s19 7 17 21c1 9 2 15 4 19-5 1-8-6-9-14-4-6-16-8-24 0-1 8-4 15-9 14 2-4 3-10 4-19z" fill="#c8913a" stroke="${INK}" stroke-width="1.6"/>`,
    phones: `<path d="M27 8c-1-5 1-8 1-8M34 7c1-5 4-7 4-7" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/><path d="M13 24a19 19 0 0 1 38 0" fill="none" stroke="${INK}" stroke-width="3"/><rect x="10" y="20" width="6" height="11" rx="2.5" fill="#0052A2" stroke="${INK}" stroke-width="1.6"/><rect x="48" y="20" width="6" height="11" rx="2.5" fill="#0052A2" stroke="${INK}" stroke-width="1.6"/>`,
  };

  const propSvg = {
    laptop: `<g transform="translate(-9 -4)"><rect x="0" y="0" width="18" height="12" rx="1.5" fill="#cfd8e3" stroke="${INK}" stroke-width="1.6"/><circle cx="9" cy="6" r="1.4" fill="${INK}"/></g>`,
    mug: `<g transform="translate(-5 -7)"><rect x="0" y="0" width="9" height="10" rx="1.5" fill="#fff" stroke="${INK}" stroke-width="1.6"/><path d="M9 3h2.5a2.5 2.5 0 0 1 0 5H9" fill="none" stroke="${INK}" stroke-width="1.6"/></g>`,
    clipboard: `<g transform="translate(-7 -8)"><rect x="0" y="0" width="13" height="17" rx="1.5" fill="#c99a5b" stroke="${INK}" stroke-width="1.6"/><rect x="2" y="3" width="9" height="12" fill="#fff"/><path d="M4 6h5M4 9h5M4 12h3" stroke="${INK}" stroke-width="1"/></g>`,
    phone: `<g transform="translate(-3 -6)"><rect x="0" y="0" width="6" height="11" rx="1.5" fill="${INK}"/></g>`,
    papers: `<g transform="translate(-8 -6)"><rect x="2" y="-2" width="13" height="15" fill="#fff" stroke="${INK}" stroke-width="1.4" transform="rotate(8 8 6)"/><rect x="0" y="0" width="13" height="15" fill="#fff" stroke="${INK}" stroke-width="1.4"/></g>`,
    box: `<g transform="translate(-11 -14)"><rect x="0" y="0" width="22" height="16" fill="#d9a865" stroke="${INK}" stroke-width="1.6"/><path d="M0 5h22M11 0v5" stroke="${INK}" stroke-width="1.2"/></g>`,
    tablet: `<g transform="translate(-7 -9)"><rect x="0" y="0" width="14" height="18" rx="2" fill="#1b2a3d" stroke="${INK}" stroke-width="1.4"/><rect x="2" y="2" width="10" height="14" fill="#4d8fd6"/></g>`,
    plant: `<g transform="translate(-6 -16)"><path d="M6 8c-6-2-8-8-6-10 4 0 6 4 6 10zM6 8c6-2 8-8 6-10-4 0-6 4-6 10z" fill="#2f855a" stroke="${INK}" stroke-width="1.2"/><path d="M1 8h10l-1.5 9h-7z" fill="#c2643f" stroke="${INK}" stroke-width="1.4"/></g>`,
    none: '',
  };

  function torso(c) {
    const T = c.top;
    const body = {
      tee: `M19 47q13-4 26 0l6 15-6 3-1 21q-12 3-24 0l-1-21-6-3z`,
      hoodie: `M18 47q14-5 28 0l6 17-6 3-1 21q-13 3-26 0l-1-21-6-3z`,
      shirt: `M20 47q12-4 24 0l5 14-5 2-1 22q-11 3-22 0l-1-22-5-2z`,
      sweater: `M19 47q13-4 26 0l5 16-5 2v22q-13 3-26 0v-22l-5-2z`,
      blazer: `M19 47q13-4 26 0l5 15-5 2-1 22q-12 3-24 0l-1-22-5-2z`,
    }[c.cut];
    let extra = '';
    if (c.cut === 'hoodie') extra = `<path d="M24 47q8 7 16 0" fill="none" stroke="${INK}" stroke-width="1.4"/><path d="M29 52v6M35 52v6" stroke="#fff" stroke-width="1.2"/>`;
    if (c.cut === 'shirt') extra = `<path d="M28 46l4 5 4-5" fill="#fff" stroke="${INK}" stroke-width="1.2"/><path d="M32 51l-2 3 2 14 2-14z" fill="${c.tie}" stroke="${INK}" stroke-width="1"/>`;
    if (c.cut === 'blazer') extra = `<path d="M27 46l5 10 5-10" fill="#fff" stroke="${INK}" stroke-width="1.2"/><path d="M32 56v28" stroke="#0e1826" stroke-width="1.2"/>`;
    if (c.cut === 'sweater') extra = `<path d="M20 82q12 3 24 0" fill="none" stroke="${INK}" stroke-width="1"/>`;
    return `<path d="${body}" fill="${T}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>${extra}`;
  }
  const leg = (x, c, cls) => {
    const pants = c.shorts ? '' : `<path d="M${x} 84v28" stroke="${INK}" stroke-width="10" stroke-linecap="round"/><path d="M${x} 84v28" stroke="${c.bottom}" stroke-width="7" stroke-linecap="round"/>`;
    return `<g class="crew__leg ${cls}" style="transform-origin:${x}px 84px"><path d="M${x} 84v37" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>${pants}<path d="M${x - 5} 123q0-6 6-6 7 0 7 6z" fill="#fff" stroke="${INK}" stroke-width="1.6"/></g>`;
  };
  const arm = (x, cls, prop) => `<g class="crew__arm ${cls}" style="transform-origin:${x}px 52px"><path d="M${x} 58l${x < 32 ? -2 : 2} 20" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/><circle cx="${x + (x < 32 ? -2 : 2)}" cy="79" r="2" fill="#fff" stroke="${INK}" stroke-width="1.4"/>${prop ? `<g transform="translate(${x + (x < 32 ? -2 : 2)} 80)">${prop}</g>` : ''}</g>`;

  function guySvg(c, i) {
    const face = `<circle cx="32" cy="24" r="17" fill="#fff" stroke="${INK}" stroke-width="2.2"/>${hairSvg[c.hair]}
      <g class="crew__eyes" style="transform-origin:32px 23px"><ellipse cx="26" cy="23" rx="2" ry="2.8" fill="${INK}"/><ellipse cx="38" cy="23" rx="2" ry="2.8" fill="${INK}"/></g>
      ${c.glasses ? `<g fill="none" stroke="${INK}" stroke-width="1.4"><circle cx="26" cy="23" r="5"/><circle cx="38" cy="23" r="5"/><path d="M31 23h2"/></g>` : ''}
      <path d="M${i % 2 ? 26 : 27} 31q6 ${i % 3 ? 5 : 4} 12 0" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>`;
    const shorts = c.shorts ? `<path d="M20 82h24l2 17h-11l-3-9-3 9h-11z" fill="${c.bottom}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>` : '';
    return `<svg viewBox="-6 -8 76 134" aria-hidden="true">
      <ellipse class="crew__shadow" cx="32" cy="124" rx="15" ry="2.5" fill="rgba(0,23,45,0.14)"/>
      <g class="crew__body">
        ${leg(27, c, 'crew__leg--a')}${leg(37, c, 'crew__leg--b')}
        ${arm(20, 'crew__arm--back', '')}
        <path d="M32 40v8" stroke="${INK}" stroke-width="2.2"/>
        ${shorts}${torso(c)}
        <g class="crew__head" style="transform-origin:32px 40px">${face}</g>
        ${arm(44, 'crew__arm--front', propSvg[c.prop])}
      </g></svg>`;
  }

  const stations = STATIONS.map(st => {
    const el = document.createElement('div');
    el.className = `crew__station crew__station--${st.kind}`;
    el.style.setProperty('--sw', stationSvg[st.kind].w);
    el.innerHTML = stationSvg[st.kind].svg;
    host.appendChild(el);
    return { ...st, el, w: stationSvg[st.kind].w };
  });
  const guys = CREW.map((c, i) => {
    const st = STATIONS.find(s => s.who === i);
    const el = document.createElement('div');
    el.className = `crew__guy crew__guy--${st ? st.kind : c.job}`;
    el.innerHTML = guySvg(st ? { ...c, prop: 'none' } : c, i);
    el.style.setProperty('--blink', `${(i * 0.73) % 4}s`);
    host.appendChild(el);
    return { el, c, x: 0, target: 0, speed: 0, dir: 1, busyUntil: 0, fixed: !!st };
  });
  // On a phone the line is short: the three at work stay and only three of the walkers are shown.
  const walkers = guys.filter(g => !g.fixed).slice(0, innerWidth < 760 ? 3 : Infinity);
  guys.forEach(g => { if (!g.fixed && !walkers.includes(g)) g.el.style.display = 'none'; });

  let W = 0, guyW = 0;
  const measure = () => { W = host.clientWidth; guyW = guys[0].el.offsetWidth; };
  const rand = (a, b) => a + Math.random() * (b - a);
  function place(g, x) { g.x = x; g.el.style.transform = `translateX(${x.toFixed(1)}px)`; g.el.style.setProperty('--face', g.dir); }
  function nextTarget(g, now) {
    const span = Math.max(0, W - guyW);
    // Somewhere new, at least a little way off, walked at an unhurried pace of its own.
    // A clear spot: not in front of a desk or the board (walkers may pass them, but never stop there).
    let t = rand(0, span);
    for (let k = 0; k < 12 && (Math.abs(t - g.x) < span * 0.12 || blocked(t)); k++) t = rand(0, span);
    g.target = t; g.dir = t >= g.x ? 1 : -1; g.speed = rand(32, 58) * (g.c.job === 'carry' ? 0.75 : 1);
    g.busyUntil = 0; g.el.classList.add('is-walking'); g.el.classList.remove('is-busy');
    g.el.style.setProperty('--face', g.dir);
  }

  // Work spots and the figures at them. u is one figure unit in px. At a desk the figure stands at its left end
  // facing it, hands over the keyboard; at the board it stands to the right, facing it, marker hand on the board.
  let zones = [];
  const blocked = x => zones.some(([a, b]) => x + guyW * 0.8 > a && x + guyW * 0.2 < b);
  function placeStations() {
    const u = guyW / 76;
    zones = [];
    for (const st of stations) {
      const sw = st.w * u, g = guys[st.who];
      let x = st.at * Math.max(0, W - sw);
      if (st.kind === 'desk') x = Math.max(x, 40 * u);
      else x = Math.min(x, Math.max(0, W - 69 * u - guyW));
      st.el.style.transform = `translateX(${x.toFixed(1)}px)`;
      g.dir = st.kind === 'desk' ? 1 : -1;
      place(g, st.kind === 'desk' ? x - 40 * u : x + 69 * u);
      zones.push(st.kind === 'desk' ? [x - 40 * u, x + sw] : [x, x + 69 * u + guyW]);
    }
  }

  measure();
  placeStations();
  // Walkers start spread over the clear stretches of the line.
  const span0 = Math.max(0, W - guyW), free = [];
  for (let x = 0; x <= span0; x += Math.max(4, guyW / 4)) if (!blocked(x)) free.push(x);
  walkers.forEach((g, i) => {
    g.dir = i % 2 ? -1 : 1;
    place(g, free.length ? free[Math.floor(((i + 0.5) / walkers.length) * free.length)] : (span0 * (i + 0.5)) / walkers.length);
    if (!reduce) { g.busyUntil = performance.now() + rand(300, 3500); g.el.classList.add('is-busy'); }
  });
  addEventListener('resize', () => { measure(); placeStations(); walkers.forEach(g => place(g, Math.min(g.x, Math.max(0, W - guyW)))); });
  if (reduce) return;

  let visible = false, last = 0, raf = 0;
  function tick(now) {
    raf = 0;
    if (!visible) return;
    const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    for (const g of walkers) {
      if (g.busyUntil) { if (now >= g.busyUntil) nextTarget(g, now); continue; }
      const step = g.speed * dt * g.dir, x = g.x + step;
      if ((g.dir > 0 && x >= g.target) || (g.dir < 0 && x <= g.target)) {
        place(g, g.target);
        // Arrived: stop and do the job for a while (turned at random, so they do not all face the same way).
        g.busyUntil = now + rand(2200, 5200); g.dir = Math.random() < 0.5 ? -1 : 1;
        g.el.style.setProperty('--face', g.dir);
        g.el.classList.remove('is-walking'); g.el.classList.add('is-busy');
      } else place(g, x);
    }
    raf = requestAnimationFrame(tick);
  }
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting; last = 0;
    if (visible && !raf) { measure(); raf = requestAnimationFrame(tick); }
  }).observe(host.closest('section') || host);
})();
