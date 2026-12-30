// Water effect for the Featured Work images: a WebGL canvas draws the current project image through a
// moving liquid surface (smooth noise displacement plus a light caustic sheen). Changing project melts the
// old image into the new one through the same surface; the pointer leaves a ripple ring as it moves. The image
// is shown in full colour.
// melt(k, liquid) (both 0..1, end of Work): liquid churns the picture with strong flow and ripples while it
// zooms; k floods it to pale from the middle outward.
// brand(k) (0..1): the MG mark appears in the water. A thin pale outline of the mark is drawn over everything, and
// wherever the pale water has reached, the mark is filled in flat brand blue #0052A2 with a soft drop shadow, so
// the flood reveals it. brand(k, done, flat): done 0..1 fades the outline out once the mark is complete; flat is
// accepted but no longer changes the look (the mark is flat from the start). The mark is drawn into a mask canvas in screen space from the page's SVG.
// Exposes window.mgWater = { show(index, instant), melt(k, liquid), brand(k, done, flat) }. If WebGL is unavailable the plain
// <img> elements stay visible.
(() => {
  const host = document.querySelector('.work__media');
  if (!host) return;
  // Nothing is set up until Work is within one screen: the pictures and the shader cost about 700KB and a long task,
  // which the home page used to pay on load for a scene far below the fold. A card picked before then is remembered.
  let early = null;
  // Safari has no requestIdleCallback.
  const idle = f => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 1000 }) : setTimeout(f, 200));
  window.mgWater = { show(i) { early = i; }, melt() {}, brand() {}, freeze() {} };
  const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); idle(setup); } }, { rootMargin: '100% 0px' });
  near.observe(host.closest('section') || host);
  // The files alone are fetched, quietly, from the first scroll: on a slow connection a quick scroll reached the scene
  // before its picture and showed a black screen.
  addEventListener('scroll', () => idle(() => host.querySelectorAll('img').forEach(im => { const f = new Image(); f.fetchPriority = 'low'; const tall = im.parentNode.querySelector('source'); f.src = tall && matchMedia(tall.media).matches ? tall.srcset : im.src; })), { once: true, passive: true });

  function setup() {
  const imgs = [...host.querySelectorAll('img')];
  // The pinned screen's height: steady while a phone's address bar slides in and out (innerHeight is not).
  const pin = host.closest('.work__pin'), stageH = () => pin?.offsetHeight || innerHeight;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.createElement('canvas');
  canvas.className = 'work__gl';
  const gl = canvas.getContext('webgl', { premultipliedAlpha: false, antialias: false });
  if (!gl) return;

  const vert = `attribute vec2 p; varying vec2 vUv; void main() { vUv = p * 0.5 + 0.5; vUv.y = 1.0 - vUv.y; gl_Position = vec4(p, 0.0, 1.0); }`;
  const frag = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vUv;
uniform sampler2D uA, uB, uMask, uMaskB;
uniform vec2 uResA, uResB, uCanvas, uMouse, uScreen;
uniform float uTime, uMix, uWave, uStir, uColor, uMelt, uLiquid, uLogo, uDone, uFlat;
// Smooth value noise (bilinear with smoothstep), cheap and free of pixel stepping.
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { return noise(p) * 0.6 + noise(p * 2.1 + 3.7) * 0.3 + noise(p * 4.3 + 9.1) * 0.1; }
// object-fit: cover for an image of size r inside the canvas.
vec2 cover(vec2 uv, vec2 r) {
  float ca = uCanvas.x / uCanvas.y, ia = r.x / r.y;
  vec2 s = ca > ia ? vec2(1.0, ia / ca) : vec2(ca / ia, 1.0);
  return (uv - 0.5) * s + 0.5;
}
void main() {
  vec2 uv = vUv;
  float t = uTime * 0.25;
  // Liquid surface: two drifting noise fields give a slow, continuous flow.
  vec2 flow = vec2(fbm(uv * 3.0 + vec2(t, t * 0.6)), fbm(uv * 3.0 + vec2(-t * 0.7, t) + 5.2)) - 0.5;
  // Pointer ripple: a ring spreading from the cursor, fading with distance.
  vec2 m = (uv - uMouse) * vec2(uCanvas.x / uCanvas.y, 1.0);
  float d = length(m);
  float ring = sin(d * 38.0 - uTime * 6.0) * exp(-d * 6.0) * uStir;
  vec2 rippleDir = d > 0.0 ? m / d : vec2(0.0);
  float strength = 0.012 + uWave * 0.07 + uMelt * 0.22;
  vec2 offset = flow * strength + rippleDir * ring * 0.018;
  // Liquid (end of Work): a faster, stronger second flow plus rings rolling out from the middle.
  vec2 c = (uv - 0.5) * vec2(uCanvas.x / uCanvas.y, 1.0);
  float cd = length(c);
  vec2 churn = vec2(fbm(uv * 4.0 + vec2(uTime * 0.6, -uTime * 0.4)), fbm(uv * 4.0 + vec2(-uTime * 0.5, uTime * 0.7) + 2.3)) - 0.5;
  offset += (churn * 0.16 + (cd > 0.0 ? c / cd : vec2(0.0)) * sin(cd * 22.0 - uTime * 5.0) * 0.025) * uLiquid;
  // Transition: the old image flows one way, the new one the other, revealed through a noisy liquid edge.
  float edge = smoothstep(uMix - 0.25, uMix + 0.25, fbm(uv * 2.5 + t) * 0.5 + uv.y * 0.5);
  vec4 a = texture2D(uA, cover(uv + offset + flow * uMix * 0.15, uResA));
  vec4 b = texture2D(uB, cover(uv + offset - flow * (1.0 - uMix) * 0.15, uResB));
  vec4 col = mix(b, a, edge);
  col.rgb = mix(vec3(dot(col.rgb, vec3(0.299, 0.587, 0.114))), col.rgb, uColor);
  // Caustic sheen: soft light bands that move with the flow.
  float caustic = pow(fbm(uv * 6.0 + flow * 4.0 + t * 1.5), 3.0);
  col.rgb += caustic * 0.18;
  // Melt: pale water wells up in pools that pop up over the picture, merge and spread out to the corners. The
  // water has a crisp wobbling edge with a blue rim and moving ripples, which calm to a flat pale at the end.
  float n = fbm(uv * 4.5 + flow * 3.0 + vec2(0.0, -uTime * 0.35)) * 0.6 + (1.0 - length(uv - 0.5) * 1.4) * 0.4;
  float th = 1.0 - uMelt * 1.6;
  float water = smoothstep(th, th + 0.025, n);
  float rim = water * (1.0 - smoothstep(th + 0.01, th + 0.05, n));
  float ripple = pow(fbm(uv * 9.0 + flow * 6.0 + vec2(uTime * 0.6, uTime * 0.3)), 2.0) * (1.0 - uMelt);
  vec3 pale = vec3(0.859, 0.902, 0.969);
  vec3 wcol = pale - vec3(0.28, 0.2, 0.06) * ripple + vec3(0.1) * smoothstep(0.5, 0.75, ripple);
  wcol = mix(wcol, vec3(0.0, 0.32, 0.64), rim * 0.55);
  col.rgb = mix(col.rgb, wcol, water);
  // MG mark (screen position ls: the canvas is scaled up to cover the screen at the end of Work). Filled only
  // where the water is, always in flat brand blue #0052A2 with a soft drop shadow (no gradient or glow).
  vec2 ls = 0.5 + (uv - 0.5) * uScreen;
  float inS = step(0.0, ls.x) * step(ls.x, 1.0) * step(0.0, ls.y) * step(ls.y, 1.0);
  vec4 mk = texture2D(uMask, ls) * inS;
  vec3 fillC = vec3(0.0, 0.322, 0.635);
  float shade = texture2D(uMaskB, ls - vec2(0.0, 0.03)).r * inS;
  col.rgb *= 1.0 - (1.0 - mk.r) * shade * water * uLogo * 0.28;
  col.rgb = mix(col.rgb, fillC, mk.r * water * uLogo);
  // Thin pale outline of the mark over the picture. It melts away where the water fills the mark, and once the
  // mark is complete (uDone) it has faded out entirely, so the finished mark has no stroke.
  col.rgb = mix(col.rgb, vec3(0.92, 0.96, 1.0), mk.g * uLogo * 0.9 * (1.0 - 0.7 * water) * (1.0 - uDone));

  gl_FragColor = col;
}`;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, vert));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, frag));
  gl.linkProgram(prog);
  // The browser compiles the shader in the background where it can; asking for the result early would hold the page.
  const bg = gl.getExtension('KHR_parallel_shader_compile');
  const wait = () => (!bg || gl.getProgramParameter(prog, bg.COMPLETION_STATUS_KHR) ? idle(build) : setTimeout(wait, 30));
  wait();

  function build() {
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const u = {};
  for (const n of ['uA', 'uB', 'uMask', 'uMaskB', 'uResA', 'uResB', 'uCanvas', 'uMouse', 'uScreen', 'uTime', 'uMix', 'uWave', 'uStir', 'uColor', 'uMelt', 'uLiquid', 'uLogo', 'uDone', 'uFlat']) u[n] = gl.getUniformLocation(prog, n);
  gl.uniform1i(u.uA, 0);
  gl.uniform1i(u.uB, 1);
  gl.uniform1i(u.uMask, 2);
  gl.uniform1i(u.uMaskB, 3);

  // Mark mask in screen space: red = the mark, green = its thin outline. A blurred copy (scaled down and up, which
  // works in every browser) gives the glow along its inside edge.
  const markSvg = document.querySelector('.work__brand svg');
  const maskTex = [gl.createTexture(), gl.createTexture()];
  function upload(tex, unit, src) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  function buildMask() {
    const vw = innerWidth, vh = stageH(), f = Math.min(vw < 760 ? 1.25 : 2, 1800 / vw);
    const c = document.createElement('canvas'); c.width = Math.round(vw * f); c.height = Math.round(vh * f);
    const x = c.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
    if (markSvg) {
      // Centred, at most 64% of the screen width and 52% of its height.
      const [bx, by, bw, bh] = markSvg.getAttribute('viewBox').split(/\s+/).map(Number);
      const k = Math.min(vw * (vw < 760 ? 0.8 : 0.64) / bw, vh * 0.52 / bh);   // a bigger share of a narrow phone screen
      const paths = [...markSvg.querySelectorAll('path')].map(pth => new Path2D(pth.getAttribute('d')));
      x.scale(f, f); x.translate(vw / 2 - bw * k / 2, vh / 2 - bh * k / 2); x.scale(k, k); x.translate(-bx, -by);
      x.globalCompositeOperation = 'lighter';
      x.fillStyle = '#f00'; paths.forEach(pth => x.fill(pth));
      x.strokeStyle = '#0f0'; x.lineWidth = 2.4 / k; x.lineJoin = 'miter'; paths.forEach(pth => x.stroke(pth));
    }
    // Blur: the canvas filter where the browser has it, else halving down four times and scaling back up.
    const b = document.createElement('canvas'); b.width = c.width; b.height = c.height;
    const bx2 = b.getContext('2d');
    if (typeof bx2.filter === 'string') { bx2.filter = `blur(${Math.round(9 * f)}px)`; bx2.drawImage(c, 0, 0); }
    if (typeof bx2.filter !== 'string' || bx2.filter === 'none') {
      let src = c;
      for (let i = 0; i < 4; i++) {
        const sm = document.createElement('canvas'); sm.width = Math.max(1, src.width >> 1); sm.height = Math.max(1, src.height >> 1);
        sm.getContext('2d').drawImage(src, 0, 0, sm.width, sm.height); src = sm;
      }
      bx2.drawImage(src, 0, 0, b.width, b.height);
    }
    upload(maskTex[0], 2, c); upload(maskTex[1], 3, b);
  }

  // Textures (clamped: WebGL 1 cannot repeat non-power-of-two images): each image is drawn into a 2D canvas first, so SVG and JPG sources upload the same way.
  const textures = imgs.map(() => null), sizes = imgs.map(() => [1, 1]);
  function load(i) {
    if (textures[i]) return Promise.resolve();
    const img = imgs[i];
    const ready = img.complete && img.naturalWidth ? Promise.resolve() : new Promise(r => { img.loading = 'eager'; img.addEventListener('load', r, { once: true }); });
    return ready.then(() => {
      const w = Math.min(1400, img.naturalWidth || 1200), h = Math.round(w * (img.naturalHeight || 900) / (img.naturalWidth || 1200));
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      textures[i] = tex; sizes[i] = [w, h];
    });
  }

  let from = 0, to = 0, mix = 1, wave = 0, stir = 0, melt = 0, liquid = 0, logo = 0, done = 0, flat = 0, mouse = [0.5, 0.5], running = false, transStart = 0;
  const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  // Pixels the water canvas may have. Phones get about a third of the desktop budget: the shader runs per pixel, and a
  // full-size canvas on a phone GPU is what made the reveal stutter.
  const BUDGET = (matchMedia('(pointer: coarse)').matches || innerWidth < 760) ? 0.55e6 : 1.6e6;
  // Measured here and kept: reading sizes in the draw loop made the browser lay out the page on every frame.
  let hostW = 1, hostH = 1, screenH = 1, screenW = 1;
  function resize() {
    // Layout size, not the on-screen one: the box is scaled up to fill the screen at the end of Work, so the canvas
    // is sized once for that zoom (within a pixel budget) and never resized while zooming: resizing mid-zoom
    // stalled for 100-200ms and cleared the canvas.
    const w = hostW = Math.max(1, host.offsetWidth), h = hostH = Math.max(1, host.offsetHeight);
    screenW = innerWidth; screenH = stageH();
    const fill = Math.max(screenW / w, screenH / h) * 1.04;
    const dpr = Math.min(Math.max(Math.min(2, devicePixelRatio || 1), fill), Math.sqrt(BUDGET / (w * h)));
    canvas.width = Math.max(1, Math.round(w * dpr)); canvas.height = Math.max(1, Math.round(h * dpr));
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  let lastNow = 0, ready = false;
  // Frozen while the finished scene fades out: the last picture stays and the shader rests.
  let still = false, lastOne = false;
  // The card is hidden until the zoom scene starts (app.js), so there is nothing to draw before that.
  const active = () => liquid > 0 || melt > 0 || logo > 0;
  // Finished: all pale water with the whole mark on it, which no longer moves. Drawn once, then the shader rests until
  // something changes, so it does not compete with Clients fading in or out.
  const settled = () => (melt >= 1 && done >= 1 && mix >= 1 && stir < 0.01 ? `${logo} ${to}` : '');
  let rested = '';
  function draw(now) {
    if (!running) return;
    if (active() && (!still || lastOne) && !(rested && rested === settled())) { render(now); lastOne = false; }
    requestAnimationFrame(draw);
  }
  function render(now) {
    lastNow = now;
    if (mix < 1) {
      const k = Math.min(1, (now - transStart) / 1300);
      mix = easeInOut(k);
      wave = Math.sin(k * Math.PI);
      if (k >= 1) { from = to; mix = 1; wave = 0; }
    }
    stir *= 0.965;
    // The pictures are in the brand blues, so they stay in full colour (no black-and-white until hovered).
    gl.uniform1f(u.uColor, 1);
    gl.uniform1f(u.uMelt, melt);
    gl.uniform1f(u.uLiquid, reduce ? 0 : liquid);
    gl.uniform1f(u.uLogo, logo); gl.uniform1f(u.uDone, done); gl.uniform1f(u.uFlat, flat);
    // Size of the fully zoomed card against the screen (its zoom covers the screen with 4% to spare); while it
    // is still growing the mark grows with it.
    const cover = Math.max(screenW / hostW, screenH / hostH) * 1.04;
    gl.uniform2f(u.uScreen, hostW * cover / screenW, hostH * cover / screenH);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, maskTex[0]);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, maskTex[1]);
    // Bind "from" to unit 0 and "to" to unit 1; the shader shows A where the edge has not yet passed.
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, textures[from]);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, textures[to]);
    gl.uniform2f(u.uResA, ...sizes[from]); gl.uniform2f(u.uResB, ...sizes[to]);
    gl.uniform2f(u.uCanvas, canvas.width, canvas.height);
    gl.uniform2f(u.uMouse, ...mouse);
    gl.uniform1f(u.uTime, reduce ? 0 : now / 1000);
    gl.uniform1f(u.uMix, mix);
    gl.uniform1f(u.uWave, reduce ? 0 : wave);
    gl.uniform1f(u.uStir, reduce ? 0 : stir);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    rested = settled();
    // The plain picture and the pale layer give way only now that there is something drawn, so nothing flashes between.
    if (!drawn && active() && textures[from] && textures[to]) { drawn = true; host.classList.add('is-drawn'); dispatchEvent(new Event('scroll')); }
  }
  let drawn = false;

  // First picture, mask and the other pictures each get their own idle moment: together they held a phone for about 150ms.
  load(0).then(() => idle(() => {
    host.appendChild(canvas);
    host.classList.add('has-gl');
    resize();
    buildMask();
    ready = true;
    dispatchEvent(new Event('scroll'));   // app.js sends the scene's current state, so drawing can start
    // Resizing clears the canvas, so draw again straight away (no blank card for a frame).
    // Resize: on a phone the address bar sliding in and out fires "resize" all through a scroll (height only). Rebuilding on
    // each one cleared the canvas (a flash) and re-uploaded the mask textures (a stall), so only real changes get through:
    // a new width, or a height change of more than the address bar, and then once the changes have stopped.
    let rw = innerWidth, rh = innerHeight, rt = 0;
    addEventListener('resize', () => {
      if (innerWidth === rw && Math.abs(innerHeight - rh) < 140) return;
      clearTimeout(rt);
      rt = setTimeout(() => { rw = innerWidth; rh = innerHeight; resize(); buildMask(); if (running) render(lastNow); }, 200);
    });
    // One picture at a time, in idle moments: all six at once held the page for about 200ms on a phone.
    const next = i => { if (i < imgs.length) load(i).then(() => idle(() => next(i + 1))); };
    idle(() => next(1));
    // Draw only while the work section is on screen.
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !running) { running = true; requestAnimationFrame(draw); }
      else if (!e.isIntersecting) running = false;
    }).observe(host);
  }));
  // Hover is decided every frame from the last known pointer position, not from enter/leave events: those do
  // not fire when the page scrolls the image under a resting cursor (Safari), which left the image grey.
  let pointer = null;
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') pointer = [e.clientX, e.clientY]; }, { passive: true });
  addEventListener('pointerdown', e => { pointer = [e.clientX, e.clientY]; }, { passive: true });
  addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') pointer = null; }, { passive: true });
  document.addEventListener('mouseleave', () => { pointer = null; });
  host.addEventListener('pointermove', e => {
    const r = host.getBoundingClientRect();
    mouse = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
    stir = Math.min(1, stir + 0.12);
  });

  window.mgWater = {
    show(i, instant) {
      if (instant) {
        // Drawn at once, before the card is first painted: the loop has been idle, so the canvas is empty or old.
        load(i).then(() => { from = to = i; mix = 1; wave = 0; if (ready) render(performance.now()); });
        return;
      }
      if (i === to) return;
      load(i).then(() => { if (mix < 1) from = to; to = i; mix = 0; transStart = performance.now(); });
    },
    melt(k, l) { melt = k; liquid = l; },
    freeze(v) { if (v && !still) lastOne = true; still = v; },
    brand(k, d = 0, f = 0) { logo = k; done = d; flat = f; },
  };
  if (early !== null) window.mgWater.show(early, true);
  }
  }
})();
