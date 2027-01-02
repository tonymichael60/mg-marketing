// The office crew on the footer line of Contact: the nine of the team, each a drawn head on a stick-figure
// body, in inline SVG. Each walks to a spot on the line, stops to do its job
// for a few seconds (types on a laptop, sips coffee, takes a call, carries a box...), then walks somewhere else.
// The marketing head and the developers sit down with their laptops for a while, then get up and walk on with them.
// The designer stays at a standing desk with a monitor. The walkers pass in front of the desk and the whiteboard.
// Walking runs only while Contact is on screen; with reduced motion they stand still, spread along the line.
(() => {
  const host = document.querySelector('.crew');
  if (!host) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const INK = '#0b1a2b';

  // The team. `face` is the drawn head; each stands on a stick-figure body.
  const CREW = [
    // The four website developers: they build the sites for clients and this one. They sit and roam too.
    { face: { src: '/assets/crew-dev1.png', x: 9, y: -9, w: 47, h: 58 }, prop: 'laptop', job: 'sit' },
    // The finance head, going over the figures.
    { face: { src: '/assets/crew-finance.png', x: 5, y: -10, w: 54, h: 61 }, prop: 'clipboard', job: 'note' },
    // The marketing head, who sits down with the laptop, then carries it about.
    { face: { src: '/assets/crew-owner.png', x: 1, y: -14, w: 57, h: 65 }, prop: 'laptop', job: 'sit' },
    // The social media manager, on the phone to clients.
    { face: { src: '/assets/crew-social.png', x: -14, y: -12, w: 89, h: 80 }, prop: 'phone', job: 'call', girl: true },
    // The production head, out shooting with the camera on a gimbal.
    { face: { src: '/assets/crew-production.png', x: 2, y: -13, w: 60, h: 63 }, prop: 'gimbal', job: 'shoot' },
    // A website developer.
    { face: { src: '/assets/crew-dev2.png', x: 6, y: -10, w: 52, h: 60 }, prop: 'laptop', job: 'sit' },
    // The graphic designer, at the second desk.
    { face: { src: '/assets/crew-design.png', x: 5, y: -10, w: 54, h: 61 }, prop: 'tablet', job: 'type' },
    // A website developer.
    { face: { src: '/assets/crew-dev3.png', x: 8, y: -10, w: 49, h: 60 }, prop: 'laptop', job: 'sit' },
    // A website developer.
    { face: { src: '/assets/crew-dev4.png', x: 7, y: -10, w: 50, h: 59 }, prop: 'laptop', job: 'sit' },
  ];

  // Work spots: where along the line (0..1), and which crew member (by index in CREW) works there.
  const STATIONS = [{ kind: 'board', at: 0.46 }, { kind: 'desk', at: 0.8, who: 6 }];   // the board has no one fixed to it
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

  const propSvg = {
    laptop: `<g transform="translate(-9 -4)"><rect x="0" y="0" width="18" height="12" rx="1.5" fill="#d0d0d0" stroke="${INK}" stroke-width="1.6"/><circle cx="9" cy="6" r="1.4" fill="${INK}"/></g>`,
    mug: `<g transform="translate(-5 -7)"><rect x="0" y="0" width="9" height="10" rx="1.5" fill="#ffffff" stroke="${INK}" stroke-width="1.6"/><path d="M9 3h2.5a2.5 2.5 0 0 1 0 5H9" fill="none" stroke="${INK}" stroke-width="1.6"/></g>`,
    clipboard: `<g transform="translate(-7 -8)"><rect x="0" y="0" width="13" height="17" rx="1.5" fill="#a3a3a3" stroke="${INK}" stroke-width="1.6"/><rect x="2" y="3" width="9" height="12" fill="#ffffff"/><path d="M4 6h5M4 9h5M4 12h3" stroke="${INK}" stroke-width="1"/></g>`,
    phone: `<g transform="translate(-5 -12)"><rect x="0" y="0" width="10" height="17" rx="2.4" fill="#6f6f6f" stroke="${INK}" stroke-width="1.6"/><rect x="2" y="2.5" width="6" height="11" rx=".8" fill="#d5d5d5"/></g>`,
    papers: `<g transform="translate(-8 -6)"><rect x="2" y="-2" width="13" height="15" fill="#ffffff" stroke="${INK}" stroke-width="1.4" transform="rotate(8 8 6)"/><rect x="0" y="0" width="13" height="15" fill="#ffffff" stroke="${INK}" stroke-width="1.4"/></g>`,
    box: `<g transform="translate(-11 -14)"><rect x="0" y="0" width="22" height="16" fill="#afafaf" stroke="${INK}" stroke-width="1.6"/><path d="M0 5h22M11 0v5" stroke="${INK}" stroke-width="1.2"/></g>`,
    tablet: `<g transform="translate(-7 -9)"><rect x="0" y="0" width="14" height="18" rx="2" fill="#3c3c3c" stroke="${INK}" stroke-width="1.4"/><rect x="2" y="2" width="10" height="14" fill="#8a8a8a"/></g>`,
    plant: `<g transform="translate(-6 -16)"><path d="M6 8c-6-2-8-8-6-10 4 0 6 4 6 10zM6 8c6-2 8-8 6-10-4 0-6 4-6 10z" fill="#717171" stroke="${INK}" stroke-width="1.2"/><path d="M1 8h10l-1.5 9h-7z" fill="#838383" stroke="${INK}" stroke-width="1.4"/></g>`,
    gimbal: `<g class="crew__gimbal" style="transform-origin:41px 80px"><g>
      <path d="M0 22V-12M0-12h-9v-7" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
      <g transform="translate(0 -6)"><rect x="-8" y="-21" width="18" height="13" rx="2" fill="#3e3e3e" stroke="${INK}" stroke-width="1.4"/><rect x="-4" y="-24" width="7" height="3.5" rx="1" fill="#3e3e3e" stroke="${INK}" stroke-width="1.2"/>
      <rect x="10" y="-19" width="6" height="9" rx="1.2" fill="#2c2c2c" stroke="${INK}" stroke-width="1.2"/><path d="M16 -18.5v8" stroke="#8a8a8a" stroke-width="1.8"/>
      <circle cx="-4.5" cy="-17.5" r="1.4" fill="#6f6f6f"/></g></g></g>`,
    none: '',
  };

  // Bodies are plain black-line stick figures under the drawn heads; the social media manager's has a dress.
  const line = (d, colour = INK, width = 2.6) => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const oval = (x, y, rx, ry) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fff" stroke="${INK}" stroke-width="2.2"/>`;
  const shoe = x => oval(x + 3, 122, 6, 2.4);
  const leg = (x, cls) => `<g class="crew__leg ${cls}" style="transform-origin:32px 86px">${line(`M32 86L${x} 121`)}${shoe(x)}</g>`;
  const torso = girl => girl
    ? `<path d="M32 44Q27 66 12 96Q32 101 55 90Q39 78 32 44z" fill="#a9adb3" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>`
    : line('M32 40Q34 62 32 86');
  // Both arms leave from the base of the neck, bent at the elbow.
  const arm = (side, cls, prop, c) => {
    const hx = 32 + 9 * side;
    return `<g class="crew__arm ${cls}" style="transform-origin:32px 50px">
      ${line(c.girl ? `M32 50Q${32 + 17 * side} 62 ${hx} 80` : `M32 50L${32 + 16 * side} 66L${hx} 80`)}
      ${oval(hx, 80, c.girl ? 3.4 : 2.6, c.girl ? 3.4 : 3)}
      ${!prop ? '' : c.prop === 'gimbal' ? prop.replace('<g>', `<g transform="translate(${hx} 80)">`) : `<g class="crew__held" transform="translate(${hx} 80)">${prop}</g>`}</g>`;
  };

  // Sitting down (.is-busy on a sitter): a chair, the legs bent over its seat, and the laptop open on the knees.
  function seat(c) {
    const chair = line('M13 70v30M13 99h24M16 100v23M35 100v23');
    const legs = [0, 6].map(dx => line(`M32 98H${45 + dx}V121`) + shoe(45 + dx)).join('');
    return `<g class="crew__seat">${chair}${legs}</g>`;
  }
  const LAP = `<g class="crew__lap"><path d="M46 91h19l6-14" fill="none" stroke="${INK}" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M47 91h18l5.4-12.6" fill="none" stroke="#d0d0d0" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></g>`;

  // The dance: eight held poses, one per beat, swapped in turn (styles.css). Each is drawn whole, body and limbs, with
  // the head left on top. `drop` lowers the body for the squats; hands stay below or beside the face.
  const POSES = [   // [drop, left elbow, left hand, right elbow, right hand, left knee, left foot, right knee, right foot]
    [0, '18 66', '24 82', '46 66', '40 82', '27 104', '24 121', '37 104', '40 121'],   // hands at the hips
    [0, '16 62', '4 74', '48 64', '38 52', '27 104', '24 121', '39 104', '42 121'],    // one hand to the mouth
    [8, '12 68', '27 64', '52 68', '37 64', '13 103', '9 121', '51 103', '55 121'],    // low, fists at the chest
    [8, '2 62', '0 38', '62 62', '64 38', '13 103', '9 121', '51 103', '55 121'],      // low, hands up
    [8, '16 72', '43 55', '48 72', '21 55', '13 103', '9 121', '51 103', '55 121'],    // arms crossed
    [4, '12 54', '-3 42', '52 54', '67 42', '16 103', '12 121', '48 103', '52 121'],   // arms flung out
    [0, '14 64', '2 56', '44 70', '36 60', '30 104', '29 121', '47 102', '60 94'],     // back kick, right
    [0, '20 70', '28 60', '50 64', '62 56', '17 102', '4 94', '34 104', '35 121'],     // back kick, left
  ];
  const moves = girl => `<g class="crew__moves">${POSES.map(([drop, le, lh, re, rh, lk, lf, rk, rf], i) => {
    const neck = `32 ${50 + drop}`, hip = `32 ${86 + drop}`, at = p => p.split(' ').map(Number);
    const limbs = line(`M${neck}L${le}L${lh}`) + line(`M${neck}L${re}L${rh}`) + line(`M${hip}L${lk}L${lf}`) + line(`M${hip}L${rk}L${rf}`);
    const ends = [lh, rh].map(p => oval(...at(p), 2.6, 3)).join('') + [lf, rf].map(p => oval(at(p)[0], at(p)[1] + 1, 6, 2.4)).join('');
    const body = girl ? `<g transform="translate(0 ${drop})">${torso(true)}</g>` : line(`M32 ${40 + drop}L${hip}`);
    return `<g class="crew__pose" style="animation-delay:${(i - POSES.length) * 0.45}s">${limbs}${body}${ends}</g>`;
  }).join('')}</g>`;

  function guySvg(c) {
    return `<svg viewBox="-6 -8 76 134" aria-hidden="true">
      <ellipse class="crew__shadow" cx="32" cy="124" rx="17" ry="2.5" fill="rgba(0,23,45,0.16)"/>
      <g class="crew__body">
        ${c.job === 'sit' ? seat(c) : ''}
        <g class="crew__legs">${leg(c.girl ? 27 : 24, 'crew__leg--a')}${leg(c.girl ? 37 : 40, 'crew__leg--b')}</g>
        ${moves(c.girl)}
        <g class="crew__upper">
        ${arm(-1, 'crew__arm--back', '', c)}
        <g class="crew__torso">${torso(c.girl)}</g>
        <g class="crew__head" style="transform-origin:32px 40px"><image href="${c.face.src}" x="${c.face.x}" y="${c.face.y}" width="${c.face.w}" height="${c.face.h}"/></g>
        ${arm(1, 'crew__arm--front', propSvg[c.prop], c)}
        </g>${c.job === 'sit' ? LAP : ''}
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
    el.innerHTML = guySvg(st ? { ...c, prop: 'none' } : c);
    const say = document.createElement('span');
    say.className = 'crew__say'; say.setAttribute('aria-hidden', 'true');
    el.appendChild(say);
    if (c.face) el.style.zIndex = '1';   // walkers pass behind the team's heads, never over them
    host.appendChild(el);
    return { el, say, c, x: 0, target: 0, speed: 0, dir: 1, busyUntil: 0, fixed: !!st };
  });
  const walkers = guys.filter(g => !g.fixed);
  guys.forEach(g => { if (!g.fixed && !walkers.includes(g)) g.el.style.display = 'none'; });

  let W = 0, guyW = 0;
  const measure = () => { W = host.clientWidth; guyW = guys[0].el.offsetWidth; layout(); };
  // Phones have no room to wander: the nine stand in one row, each in a place of their own (`home`), without the
  // desk and the board. The social media manager takes the end, as their hair is the widest.
  const phone = matchMedia('(max-width: 760px)');
  function layout() {
    const order = ['social', 'dev1', 'finance', 'owner', 'production', 'dev2', 'design', 'dev3', 'dev4']
      .map(name => guys.find(g => g.c.face.src.includes(name)));
    const slot = W / order.length;
    order.forEach((g, i) => {
      g.home = phone.matches ? i * slot + (slot - guyW) / 2 : null;
      g.room = Math.max(0, (slot - guyW * 0.85) / 2);
    });
  }
  const rand = (a, b) => a + Math.random() * (b - a);
  function place(g, x) { g.x = x; g.el.style.transform = `translateX(${x.toFixed(1)}px)`; g.el.style.setProperty('--face', g.dir); }
  function nextTarget(g, now) {
    const span = Math.max(0, W - guyW);
    // Somewhere new, at least a little way off, walked at an unhurried pace of its own.
    // A clear spot: not in front of a desk or the board (walkers may pass them, but never stop there).
    let t = rand(0, span);
    const taken = x => guys.some(o => o !== g && !o.fixed && Math.abs(o.target - x) < guyW * 0.9);
    for (let k = 0; k < 20 && (Math.abs(t - g.x) < span * 0.12 || blocked(t) || taken(t)); k++) t = rand(0, span);
    if (g.home !== null) t = g.home + rand(-g.room, g.room);
    g.target = t; g.dir = t >= g.x ? 1 : -1; g.speed = rand(32, 58) * (g.c.job === 'carry' ? 0.75 : 1);
    g.busyUntil = 0; g.el.classList.add('is-walking'); g.el.classList.remove('is-busy', 'is-dancing');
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
      if (g) { g.dir = 1; place(g, g.home ?? x - 40 * u); }
      zones.push(g ? [x - 40 * u, x + sw] : [x, x + sw]);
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
    g.target = g.x;
    if (!reduce) { g.busyUntil = performance.now() + (g.c.job === 'sit' ? rand(2500, 9000) : rand(300, 3500)); g.el.classList.add('is-busy'); }
  });
  addEventListener('resize', () => { measure(); placeStations(); walkers.forEach(g => place(g, g.home ?? Math.min(g.x, Math.max(0, W - guyW)))); });
  walkers.forEach(g => { if (g.home !== null) { place(g, g.home); g.target = g.x; } });
  if (reduce) return;

  // Every so often the office does something together: the finance head throws cash, then finds money missing,
  // everyone meets about it, and it ends in a joke. A head is one drawing, so the feeling shows in the bubble
  // over it and in how the figure moves.
  const byFace = name => guys.find(g => g.c.face.src.includes(name));
  const finance = byFace('finance'), owner = byFace('owner'), social = byFace('social'),
    production = byFace('production'), designer = byFace('design'), dev = byFace('dev1'), dev2 = byFace('dev2');
  const MOODS = ['is-happy', 'is-tense', 'is-laughing', 'is-throwing'];
  function mood(g, m) { g.el.classList.remove(...MOODS); if (m) g.el.classList.add(m); }
  function say(g, text) {
    g.say.textContent = text || '';
    g.say.classList.toggle('is-on', !!text);
    if (!text) return;
    // Kept inside the line at either end.
    const half = g.say.offsetWidth / 2, mid = g.x + guyW / 2;
    g.say.style.setProperty('--dx', `${Math.min(Math.max(mid, half), W - half) - mid}px`);
  }
  function hold(g) {   // stand still until the scene lets go
    if (g.fixed) return;
    g.held = true; g.busyUntil = Infinity; g.el.classList.remove('is-walking', 'is-busy');
  }
  function release() {
    const now = performance.now();
    guys.forEach(g => { say(g); mood(g); if (g.held) { g.held = false; nextTarget(g, now); } });
  }
  function note() {   // one banknote, tossed from the finance head's hand
    const n = document.createElement('i');
    n.className = 'crew__note'; n.textContent = '\u20b9';
    host.appendChild(n);
    const x = finance.x + guyW / 2, h = -guyW * 1.1, dx = rand(-110, 110);
    n.animate([
      { transform: `translate(${x}px, ${h}px) rotate(0deg)`, opacity: 1 },
      { transform: `translate(${x + dx * 0.6}px, ${h - rand(40, 90)}px) rotate(${rand(-200, 200)}deg)`, opacity: 1, offset: 0.4 },
      { transform: `translate(${x + dx}px, -8px) rotate(${rand(-360, 360)}deg)`, opacity: 0 },
    ], { duration: rand(1300, 2000), easing: 'ease-in-out' }).onfinish = () => n.remove();
  }
  // The meeting: the walkers gather in the middle, shoulder to shoulder, facing in.
  function gather() {
    const gap = Math.min(guyW * 1.05, (W - guyW) / (walkers.length - 1));
    const order = [...walkers].sort((a, b) => a.x - b.x);
    order.forEach((g, i) => {
      g.held = true; g.busyUntil = 0; g.speed = 120;
      g.target = g.home ?? W / 2 - guyW / 2 + (i - (order.length - 1) / 2) * gap;
      g.dir = g.target >= g.x ? 1 : -1; g.el.style.setProperty('--face', g.dir);
      g.el.classList.remove('is-busy'); g.el.classList.add('is-walking');
    });
  }
  const line_ = (at, g, text, m, ms = 2200) => [[at, () => { say(g, text); mood(g, m); }], [at + ms, () => say(g)]];
  const everyone = (at, feeling) => guys.map((g, i) => [at + i * 130, () => mood(g, feeling)]);
  // Digital marketing jokes, two to a meeting, a fresh pair each time round: [who asks, the line, who answers, the answer].
  const JOKES = [
    [social, 'Client wants to go viral by Friday', finance, 'On a \u20b9500 budget?'],
    [dev, 'Best place to hide a body?', dev2, 'Page 2 of Google.'],
    [owner, 'How are our reels doing?', social, '3 views. 2 are mine.'],
    [production, 'Client says: \u201cmake the logo bigger\u201d', designer, 'Again?!'],
    [finance, '\u20b950,000 ad spend. 1 lead.', owner, 'But what a lead!'],
    [designer, 'Sent final_v7_REAL_final.png', owner, 'Client wants v1.'],
  ];
  let joke = 0;
  const tell = at => {
    const [who, setup, other, punch] = JOKES[joke++ % JOKES.length];
    return [...line_(at, who, setup, 'is-happy', 2800), ...line_(at + 3000, other, punch, 'is-tense', 2000)];
  };
  const SCENES = [
    () => [   // pay day
      [0, () => { hold(finance); mood(finance, 'is-throwing'); say(finance, 'Cash!'); }],
      ...Array.from({ length: 28 }, (_, i) => [i * 150, note]),
      [1200, () => mood(social, 'is-happy')], [1600, () => mood(dev, 'is-happy')],
      [4600, release],
    ],
    () => [   // where did it go
      [0, () => { hold(finance); mood(finance, 'is-tense'); say(finance, 'Wait\u2026 money missing!'); }],
      [1600, () => { guys.forEach(hold); }],
      ...everyone(1700, 'is-tense'),
      ...line_(3600, owner, 'Where did it go?', 'is-tense'),
      ...line_(5600, finance, 'Check the bills!', 'is-tense'),
      [8000, () => { guys.forEach(g => { say(g); mood(g); }); gather(); }],
      // straight on into the meeting, and the joke that ends it
      ...line_(11200, owner, 'Team meeting.'),
      ...line_(13200, finance, 'Budget first.', 'is-tense'),
      ...line_(15200, dev2, 'Site is live!', 'is-happy'),
      ...line_(17200, social, 'Client paid!', 'is-happy'),
      ...line_(19200, finance, 'Found the money!', 'is-happy'),
      ...tell(21400), ...tell(26600),
      ...everyone(31800, 'is-laughing'), [31800, () => say(production, 'HA HA!')],
      [35600, release],
    ],
    () => [   // the designer asks for a coffee
      [0, () => { guys.forEach(hold); }],
      // the designer wants a coffee brought over, and hears about it
      ...line_(500, designer, 'Can someone get me a coffee?', null),
      ...line_(3000, owner, 'Coffee? Where\u2019s the poster?', 'is-tense'),
      ...line_(5400, production, 'Your legs on leave?', 'is-happy'),
      ...line_(7800, social, 'I take client calls, not orders!', 'is-happy'),
      ...line_(10200, dev, 'Error 404: waiter not found', 'is-happy'),
      ...line_(12600, finance, 'Not in the budget!', 'is-tense'),
      ...everyone(15000, 'is-laughing'), [15000, () => say(designer, 'Okay, okay\u2026 I\u2019ll go!')],
      [18500, release],
    ],
  ];
  // Between those, two or three picked at random stop and dance. (Not the one holding the camera rig.)
  function dance() {
    const now = performance.now();
    const free = walkers.filter(g => !g.held && g.c.job !== 'shoot').sort(() => Math.random() - 0.5);
    free.slice(0, Math.random() < 0.5 ? 2 : 3).forEach(g => {
      g.busyUntil = now + 7200;
      g.el.classList.remove('is-walking', 'is-busy'); g.el.classList.add('is-dancing');
    });
  }
  let scene = null, clock = 0, sceneAt = 11000, danceAt = 1500, turn = 0;
  function direct(dt) {
    clock += dt * 1000;
    if (!scene) {
      if (clock >= danceAt && sceneAt - clock > 8000) { danceAt = Infinity; dance(); }
      if (clock < sceneAt) return;
      guys.forEach(g => g.el.classList.remove('is-dancing'));
      scene = SCENES[turn++ % SCENES.length]().sort((a, b) => a[0] - b[0]);
      sceneAt = clock;
    }
    while (scene.length && clock - sceneAt >= scene[0][0]) scene.shift()[1]();
    if (!scene.length) { scene = null; sceneAt = clock + rand(10000, 13000); danceAt = clock + 800; }
  }

  let visible = false, last = 0, raf = 0;
  function tick(now) {
    raf = 0;
    if (!visible) return;
    const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    direct(dt);
    for (const g of walkers) {
      if (g.busyUntil) { if (now >= g.busyUntil) nextTarget(g, now); continue; }
      const step = g.speed * dt * g.dir, x = g.x + step;
      if ((g.dir > 0 && x >= g.target) || (g.dir < 0 && x <= g.target)) {
        place(g, g.target);
        if (g.held) {
          g.busyUntil = Infinity; g.dir = g.x + guyW / 2 < W / 2 ? 1 : -1;
          g.el.style.setProperty('--face', g.dir); g.el.classList.remove('is-walking');
          continue;
        }
        // Arrived: stop and do the job for a while (turned at random, so they do not all face the same way).
        g.busyUntil = now + (g.c.job === 'sit' ? rand(6000, 12000) : rand(2200, 5200)); g.dir = Math.random() < 0.5 ? -1 : 1;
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
