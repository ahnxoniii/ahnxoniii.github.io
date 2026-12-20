// The four looping drawings on the Research page. Each one is drawn on a 640 x 360 canvas.
(() => {
  const W = 640, H = 360, TAU = Math.PI * 2;
  const GOLD = '#ffcf96', IVORY = '#f4efe6', MUTED = '#a9adb5';
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const ease = (t, a, b) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); };
  const mix = (a, b, k) => Array.isArray(a) ? a.map((v, i) => mix(v, b[i], k)) : a + (b - a) * k;
  const random = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const font = (c, size, weight = 500) => { c.font = `${weight} ${size}px Pretendard, sans-serif`; };
  function tag(c, text, x, y, right) {
    font(c, 21); const w = c.measureText(text).width + 24; if (right) x -= w;
    c.fillStyle = 'rgb(8 9 11 / .78)'; c.beginPath(); c.roundRect(x, y - 34, w, 34, 6); c.fill();
    c.fillStyle = IVORY; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(text, x + 12, y - 16);
  }

  /* ---------- Super-resolution: a butterfly with plenty of fine detail ---------- */
  let sharp, coarse;
  function paintButterfly() {
    sharp = sheet(W * 2, H * 2); const c = sharp.getContext('2d'), r = random(7); c.scale(2, 2);
    c.fillStyle = '#16302b'; c.fillRect(0, 0, W, H);
    const leaf = (x, y, len, wide, turn, hue, light) => {
      c.save(); c.translate(x, y); c.rotate(turn);
      const shape = new Path2D(); shape.moveTo(0, 0); shape.quadraticCurveTo(len * .45, -wide, len, 0); shape.quadraticCurveTo(len * .45, wide, 0, 0);
      c.fillStyle = `hsl(${hue} 42% ${light}%)`; c.fill(shape); c.clip(shape);
      c.strokeStyle = `hsl(${hue - 25} 50% ${light + 20}%)`; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, 0); c.lineTo(len, 0); c.stroke();
      c.lineWidth = .7; c.beginPath();
      for (let i = 0; i < len; i += 8) for (const s of [-1, 1]) { c.moveTo(i, 0); c.quadraticCurveTo(i + wide * .4, s * wide * .35, i + wide * .95, s * wide); }
      c.stroke(); c.restore();
    };
    for (let i = 0; i < 46; i++) leaf(r() * W * 1.1 - 60, r() * H * 1.1 - 10, 110 + r() * 130, 26 + r() * 26, r() * TAU, 145 + r() * 30, 14 + i * .3 + r() * 5);
    const fore = new Path2D('M0,-14 C-50,-95 -150,-150 -214,-136 C-232,-128 -206,-70 -186,-30 C-168,2 -60,14 0,10 Z');
    const hind = new Path2D('M0,0 C-60,0 -150,2 -164,32 C-176,78 -132,138 -92,134 C-50,130 -14,70 0,30 Z');
    c.translate(W / 2, H / 2 + 4); c.rotate(-.08); c.scale(1.18, 1.18);
    for (const side of [1, -1]) for (const [wing, tipX, tipY, n] of [[hind, -150, 110, 9], [fore, -235, -95, 10]]) {
      c.save(); c.scale(side, 1);
      c.shadowColor = 'rgb(0 0 0 / .55)'; c.shadowBlur = 26; c.shadowOffsetY = 12; c.fillStyle = '#e8842a'; c.fill(wing); c.shadowColor = 'transparent';
      c.clip(wing);
      const g = c.createRadialGradient(-20, 0, 10, -20, 0, 230); g.addColorStop(0, '#8f3a12'); g.addColorStop(.35, '#ef8d2c'); g.addColorStop(.75, '#ffbf5a'); g.addColorStop(1, '#d96a1c');
      c.fillStyle = g; c.fillRect(-260, -170, 280, 330);
      const at = Math.atan2(tipY, tipX), spread = wing === fore ? .62 : .78;
      for (let i = 0; i < 520; i++) { // scales
        const a = at + (r() - .5) * 2.1, d = 30 + r() * 215; c.strokeStyle = r() < .5 ? 'rgb(90 30 5 / .34)' : 'rgb(255 236 180 / .4)'; c.lineWidth = .7;
        c.beginPath(); c.moveTo(Math.cos(a) * d, Math.sin(a) * d); c.lineTo(Math.cos(a) * (d + 11), Math.sin(a) * (d + 11)); c.stroke();
      }
      c.strokeStyle = '#1c0f0a'; c.lineWidth = 2.3;
      for (let i = 0; i < n; i++) { const a = at + (i / (n - 1) - .5) * 2 * spread; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(Math.cos(a - .12) * 120, Math.sin(a - .12) * 120, Math.cos(a) * 290, Math.sin(a) * 290); c.stroke(); }
      c.lineWidth = 34; c.stroke(wing);
      c.setLineDash([.1, 9.5]); c.lineCap = 'round'; c.strokeStyle = '#fff6e0'; c.save(); c.translate(-95 * .07, wing === fore ? -4 : 4.5); c.scale(.93, .93); c.lineWidth = 4.6; c.stroke(wing); c.restore();
      c.restore();
    }
    c.lineCap = 'round'; c.strokeStyle = '#1c0f0a'; c.lineWidth = 2;
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 3, -38); c.quadraticCurveTo(s * 14, -90, s * 46, -112); c.stroke(); c.fillStyle = '#1c0f0a'; c.beginPath(); c.arc(s * 46, -112, 4, 0, TAU); c.fill(); }
    c.fillStyle = '#24140d'; c.beginPath(); c.ellipse(0, 12, 9, 56, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(0, -42, 9, 0, TAU); c.fill();
    c.strokeStyle = '#c98a4a'; c.lineWidth = 1.5; for (let y = -24; y < 62; y += 6) { c.beginPath(); c.moveTo(-6, y); c.quadraticCurveTo(0, y + 3, 6, y); c.stroke(); }
    coarse = sheet(64, 36); // the low-resolution input really is a shrunken copy
    let from = sharp; for (let w = W; w > 64; w /= 2) { const s = sheet(w, w * 9 / 16), k = s.getContext('2d'); k.imageSmoothingQuality = 'high'; k.drawImage(from, 0, 0, s.width, s.height); from = s; }
    const k = coarse.getContext('2d'); k.imageSmoothingQuality = 'high'; k.drawImage(from, 0, 0, 64, 36);
  }
  function single(c, t) { // low resolution, swept into high resolution
    if (!sharp) paintButterfly();
    const x = W * (ease(t, 1.1, 3.9) - ease(t, 6, 7.4));
    c.imageSmoothingEnabled = false; c.drawImage(coarse, 0, 0, W, H); c.imageSmoothingEnabled = true;
    if (x > 0) c.drawImage(sharp, 0, 0, x * 2, H * 2, 0, 0, x, H);
    if (x > 0 && x < W) { const g = c.createLinearGradient(x - 46, 0, x, 0); g.addColorStop(0, 'rgb(255 207 150 / 0)'); g.addColorStop(1, 'rgb(255 207 150 / .4)'); c.fillStyle = g; c.fillRect(x - 46, 0, 46, H); c.fillStyle = GOLD; c.fillRect(x - 1.5, 0, 3, H); }
    if (x > 190) tag(c, 'High resolution', 14, H - 14);
    if (x < W - 190) tag(c, 'Low resolution', W - 14, H - 14, true);
  }
  // Reference-based: detail is found in another photo of the same thing and carried over.
  const P = 300, TOP = 14, LEFT = 14, RIGHT = W - 14 - P, N = 6, CELL = P / N, TURN = .3, ZOOM = .84, CROP = [170, 20, 320]; // CROP: the part of the picture shown (x, y, size)
  const order = (() => { const r = random(3), a = [...Array(N * N).keys()]; for (let i = a.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; })();
  function reference(c, t) {
    if (!sharp) paintButterfly();
    const [cx, cy, cs] = CROP, k = P / cs;
    c.fillStyle = '#15171b'; c.fillRect(0, 0, W, H);
    const panel = (x, f) => { c.save(); c.beginPath(); c.roundRect(x, TOP, P, P, 6); c.clip(); f(); c.restore(); };
    const place = image => c.drawImage(image, -cx * k, -cy * k, W * k, H * k);
    const full = ease(t, 7.6, 8.4);
    panel(LEFT, () => { c.translate(LEFT, TOP); c.imageSmoothingEnabled = false; place(coarse); c.imageSmoothingEnabled = true; });
    panel(RIGHT, () => { c.fillStyle = '#16302b'; c.fillRect(RIGHT, TOP, P, P); c.translate(RIGHT + P / 2, TOP + P / 2); c.rotate(TURN); c.scale(ZOOM, ZOOM); c.translate(-P / 2, -P / 2); place(sharp); });
    order.forEach((cell, i) => {
      const gap = i < 6 ? i * .42 : 2.5 + (i - 6) * .075, at = .9 + gap, p = ease(t, at, at + .75); if (t < at) return;
      const u = (cell % N + .5) * CELL - P / 2, v = ((cell / N | 0) + .5) * CELL - P / 2;
      const sx = RIGHT + P / 2 + (u * Math.cos(TURN) - v * Math.sin(TURN)) * ZOOM, sy = TOP + P / 2 + (u * Math.sin(TURN) + v * Math.cos(TURN)) * ZOOM;
      const x = mix(sx, LEFT + P / 2 + u, p), y = mix(sy, TOP + P / 2 + v, p) - Math.sin(p * Math.PI) * 16, turn = mix(TURN, 0, p), size = mix(ZOOM, 1, p);
      c.save(); c.globalAlpha = 1 - full; if (p === 1) { c.beginPath(); c.roundRect(LEFT, TOP, P, P, 6); c.clip(); }
      if (p < 1) { c.strokeStyle = 'rgb(255 207 150 / .55)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(sx, sy); c.lineTo(x, y); c.stroke(); }
      c.translate(x, y); c.rotate(turn); c.scale(size, size);
      c.save(); c.beginPath(); c.rect(-CELL / 2, -CELL / 2, CELL + .4, CELL + .4); c.clip(); c.translate(-u - P / 2, -v - P / 2); place(sharp); c.restore();
      if (p < 1) { c.strokeStyle = GOLD; c.lineWidth = 2.5; c.strokeRect(-CELL / 2, -CELL / 2, CELL, CELL); }
      c.restore();
    });
    font(c, 20); c.fillStyle = IVORY; c.textBaseline = 'middle'; c.textAlign = 'center';
    c.fillText(t > 6.3 && full < .5 ? 'Output' : 'Low-resolution input', LEFT + P / 2, H - 22); c.fillText('Reference image', RIGHT + P / 2, H - 22);
  }

  /* ---------- Sign language production: a signer made of keypoints ---------- */
  // A hand: wrist x, y; direction (radians, 0 = fingers up); which side the thumb is on; curl of thumb, index, middle, ring, little finger.
  const REST = [-.5, 1.5, 2.1, -1, [.3, .35, .4, .45, .5]];
  const HELLO_A = [-.98, -.72, .72, 1, [0, 0, 0, 0, 0]], HELLO_B = [-1.62, -.72, -.12, 1, [0, 0, 0, 0, 0]];
  const ILY = [-1.42, -.12, 0, 1, [-1, 0, 1, 1, 0]]; // thumb, index and little finger out: "I love you" in ASL
  const FINGERS = [[.24, -.9, .13, [.44, .27, .2]], [.05, -.96, .03, [.5, .3, .21]], [-.14, -.91, -.07, [.45, .28, .2]], [-.31, -.8, -.19, [.34, .2, .17]]];
  const THUMB = { out: [[.27, -.24], [.54, -.46], [.8, -.62], [1.0, -.74]], flat: [[.24, -.26], [.38, -.54], [.43, -.8], [.44, -1]], in: [[.24, -.26], [.36, -.55], [.14, -.64], [-.06, -.62]] };
  function hand([wx, wy, turn, side, curl]) {
    const p = [[0, 0]], open = curl[0] < 0 ? mix(THUMB.flat, THUMB.out, -curl[0]) : mix(THUMB.flat, THUMB.in, curl[0]);
    p.push(...open);
    FINGERS.forEach(([x, y, lean, bones], f) => {
      p.push([x, y]); let a = 0;
      bones.forEach((len, j) => { a += curl[f + 1] * [1.45, 1.7, .5][j]; const d = len * Math.cos(a), s = lean * (1 - curl[f + 1] * .8); x += Math.sin(s) * d; y -= Math.cos(s) * d; p.push([x, y]); });
    });
    const S = .43, co = Math.cos(turn), si = Math.sin(turn);
    return p.map(([x, y]) => [wx + (x * side * co - y * si) * S, wy + (x * side * si + y * co) * S]);
  }
  const oval = (cx, cy, rx, ry, n, a0 = 0, a1 = TAU, closed = true) => Array.from({ length: n }, (_, i) => { const a = a0 + (a1 - a0) * i / (closed ? n : n - 1); return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
  function signer(right, smile, brow, sway) {
    const points = [], bones = [], add = (list, kind, links) => { const o = points.length; list.forEach(p => points.push([...p, kind])); links.forEach(([a, b]) => bones.push([o + a, o + b, kind])); };
    const chain = (n, closed) => Array.from({ length: closed ? n : n - 1 }, (_, i) => [i, (i + 1) % n]);
    const left = hand(REST).map(([x, y]) => [-x, y]), r = hand(right), hx = sway * .05;
    const elbow = (sx, sy, [wx, wy], out) => { // two-bone reach
      const A = 1.12, B = 1.06, dx = wx - sx, dy = wy - sy, d = Math.min(Math.hypot(dx, dy), A + B - .01), a = Math.acos(clamp((A * A + d * d - B * B) / (2 * A * d), -1, 1)), base = Math.atan2(dy, dx);
      const q = [base + a, base - a].map(v => [sx + Math.cos(v) * A, sy + Math.sin(v) * A]); return q.sort((m, n) => (n[1] + n[0] * out * .5) - (m[1] + m[0] * out * .5))[0];
    };
    add([[0, .12], [-.86, .22], elbow(-.86, .22, r[0], -1), r[0], [.86, .22], elbow(.86, .22, left[0], 1), left[0], [-.55, 2], [.55, 2], [hx * .5, -.3]], 'body', [[0, 1], [1, 2], [2, 3], [0, 4], [4, 5], [5, 6], [1, 7], [4, 8], [0, 9]]);
    for (const h of [r, left]) add(h, 'hand', [0, 1, 2, 3, 4].flatMap(f => [[0, f * 4 + 1], [f * 4 + 1, f * 4 + 2], [f * 4 + 2, f * 4 + 3], [f * 4 + 3, f * 4 + 4]]));
    const y = -1.02; add(oval(hx, y, .5, .66, 26), 'face', chain(26, true));
    for (const s of [-1, 1]) { add(oval(hx + s * .2, y - .1, .09, .045 - smile * .012, 8), 'face', chain(8, true)); add(oval(hx + s * .2, y - .16 - brow * .07, .13, .08, 5, Math.PI * 1.15, Math.PI * 1.85, false), 'face', chain(5)); }
    add([[hx, y - .06], [hx, y + .12], [hx - .05, y + .15], [hx + .05, y + .15]], 'face', [[0, 1], [2, 3]]);
    const mouth = side => [-1, -.5, 0, .5, 1].map(u => [hx + u * (.14 + smile * .07), y + .36 - smile * .05 * Math.abs(u) * 1.6 + side * (1 - u * u) * (.025 + smile * .05) + (1 - u * u) * smile * .02]);
    add(mouth(-1), 'face', chain(5)); add(mouth(1), 'face', chain(5));
    return { points, bones };
  }
  function draw(c, { points, bones }, x, y, scale, moved, shown = 1) {
    const at = points.map(([px, py], i) => { const m = moved ? moved(i) : [0, 0]; return [x + (px + m[0]) * scale, y + (py + m[1]) * scale]; });
    const color = { body: '#8f939c', hand: GOLD, face: IVORY }, width = { body: 4, hand: 2.6, face: 1.8 }, dot = { body: 4.6, hand: 2.9, face: 1.9 };
    c.lineCap = 'round';
    for (const kind of ['body', 'face', 'hand']) {
      c.strokeStyle = color[kind]; c.lineWidth = width[kind]; c.globalAlpha = shown * (kind === 'face' ? .75 : .9); c.beginPath();
      for (const [a, b, k] of bones) if (k === kind) { c.moveTo(...at[a]); c.lineTo(...at[b]); } c.stroke();
      c.globalAlpha = 1; c.fillStyle = color[kind];
      at.forEach(([px, py], i) => { if (points[i][2] !== kind) return; c.beginPath(); c.arc(px, py, dot[kind], 0, TAU); c.fill(); });
    }
  }
  const wave = (t, a, b) => ease(t, a, a + .3) * (1 - ease(t, b - .3, b)) * Math.sin((t - a) * 7);
  const backdrop = c => { c.fillStyle = '#15171b'; c.fillRect(0, 0, W, H); };
  function heading(c, text, y) { font(c, 19); c.fillStyle = MUTED; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(text, 92, y); }
  function word(c, text, y, on) { font(c, 33, 600); c.fillStyle = IVORY; c.globalAlpha = .38; c.fillText(text, 92, y); c.globalAlpha = on; c.fillStyle = GOLD; c.fillText(text, 92, y); c.globalAlpha = 1; }
  function sentence(c, t) { // words in, signs out
    backdrop(c);
    let r = mix(REST, HELLO_A, ease(t, .5, 1.3)); r = mix(r, HELLO_B, ease(t, 1.5, 2.2)); r = mix(r, ILY, ease(t, 2.9, 3.6)); r = mix(r, REST, ease(t, 6, 6.9));
    r[0] += wave(t, 3.7, 5.9) * .07;
    const hello = ease(t, .4, .8) * (1 - ease(t, 2.6, 3)), love = ease(t, 2.8, 3.2) * (1 - ease(t, 5.8, 6.3));
    heading(c, 'Text', 128); word(c, 'Hello,', 170, hello); word(c, 'I love you', 214, love);
    draw(c, signer(r, Math.max(hello * .6, love), hello, Math.sin(t * .898) * .6), 445, 175, 91);
  }
  const noise = (() => { const r = random(11), g = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(TAU * r()); return Array.from({ length: 140 }, () => [g(), g() * .62, r() * TAU]); })();
  function diffusion(c, t) { // random points, denoised step by step into a pose
    backdrop(c);
    const p = ease(t, .7, 4.3) * (1 - ease(t, 7.3, 8)), left = Math.pow(1 - p, 1.35), step = Math.round((1 - p) * 1000), r = [...ILY]; r[0] += wave(t, 4.5, 7.2) * .07;
    const s = signer(r, 1, 0, 0), middle = [-.1, .1];
    draw(c, s, 445, 175, 91, i => { const n = noise[i % noise.length], q = s.points[i]; return [0, 1].map(a => left * (middle[a] - q[a] + n[a] * .95 + Math.sin(t * 2.4 + n[2] + a * 1.6) * .07)); }, Math.pow(p, 5));
    heading(c, 'Text', 104); word(c, 'I love you', 146, 1);
    heading(c, step ? 'Denoising' : 'Sign pose', 208);
    c.fillStyle = '#34373f'; c.beginPath(); c.roundRect(92, 224, 150, 6, 3); c.fill(); if (p > .02) { c.fillStyle = GOLD; c.beginPath(); c.roundRect(92, 224, 150 * p, 6, 3); c.fill(); }
    font(c, 19); c.fillStyle = IVORY; c.fillText(`step ${step}`, 92, 258);
  }

  // name: [drawing, seconds per loop, the moment shown to people who turned animations off]
  const SCENES = { single: [single, 7.8, 2.5], reference: [reference, 8.4, 2.4], sentence: [sentence, 7, 4.6], diffusion: [diffusion, 8, 5.2] };
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  for (const box of document.querySelectorAll('.slides')) {
    const views = [...box.querySelectorAll('canvas')]; let index = 0, start = performance.now(), visible = false, frame = 0;
    const paint = now => {
      frame = 0; const view = views[index], [scene, length, pose] = SCENES[view.dataset.scene], size = Math.round(Math.max(1, view.clientWidth) * Math.min(devicePixelRatio || 1, 2));
      if (view.width !== size) { view.width = size; view.height = Math.round(size * H / W); }
      const c = view.getContext('2d'); c.setTransform(view.width / W, 0, 0, view.height / H, 0, 0); c.globalAlpha = 1;
      scene(c, still.matches ? pose : Math.max(0, now - start) / 1000 % length);
      if (visible && !still.matches) frame = requestAnimationFrame(paint);
    };
    const wake = () => { if (!frame) frame = requestAnimationFrame(paint); };
    const turn = by => { index = (index + by + views.length) % views.length; views.forEach((v, i) => { v.hidden = i !== index; }); start = performance.now(); wake(); };
    box.querySelector('.prev').onclick = () => turn(-1); box.querySelector('.next').onclick = () => turn(1);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); }).observe(box);
    addEventListener('resize', wake); still.addEventListener('change', wake); document.fonts?.ready.then(wake);
  }
})();
