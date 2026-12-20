// Home page artwork: two hands appear out of the dark, shape a sphere of light as the
// hands take turns, then the arms come out of the dark and hold the name between the palms. Click to replay.
// The figure is in avatar.js. Hand movements are in stroke(), camera in shot().
(() => {
  const TIMELINE = { lift: [.5, 2.5], settle: [5.1, 6.7], name: 6.5, end: 11.5 };
  // How it is filmed: close up with a wide lens, so the hands loom.
  // lens: half the angle of view. orb: size of the sphere. reach: how far the palms stay from its centre.
  // first: where the hands appear. embrace: how far they open on the way in. back: when the camera draws back.
  // frames: [metres seen top to bottom, least metres seen across, height looked at] at the start, middle and end.
  const LOOK = { lens: .44, orb: .108, reach: [.130, .146], first: [.105, 1.12, .38], embrace: .05, back: [.9, 2.9], frames: [[.40, .60, 1.185], [.56, .62, 1.255], [.54, .63, 1.245]] };
  const canvas = document.getElementById('scene');
  const title = document.querySelector('.intro h1');
  const gl = canvas.getContext('webgl', { antialias: true, stencil: true });
  if (!gl) return; // the plain heading stays visible

  // ---- Maths (3x3 matrices are row by row) ----
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const sub = (a, b) => add(a, b, -1);
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const flat = (a, n) => unit(add(a, n, -dot(a, n))); // a, made perpendicular to n
  const mix = (a, b, k) => a + (b - a) * k;
  const mix3 = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
  const clamp = x => Math.min(1, Math.max(0, x));
  const ease = (a, b, t) => { const x = clamp((t - a) / (b - a)); return x * x * x * (x * (x * 6 - 15) + 10); };
  const mul = (a, b) => [0, 3, 6].flatMap(r => [0, 1, 2].map(c => a[r] * b[c] + a[r + 1] * b[c + 3] + a[r + 2] * b[c + 6]));
  const turn = (m, v) => [0, 3, 6].map(r => m[r] * v[0] + m[r + 1] * v[1] + m[r + 2] * v[2]);
  const spin = ([x, y, z], a) => {
    const c = Math.cos(a), s = Math.sin(a), k = 1 - c;
    return [x * x * k + c, x * y * k - z * s, x * z * k + y * s, x * y * k + z * s, y * y * k + c, y * z * k - x * s, x * z * k - y * s, y * z * k + x * s, z * z * k + c];
  };
  // The rotation that takes directions (a0, b0) to (a1, b1).
  const align = (a0, b0, a1, b1) => {
    const A = [a0, flat(b0, a0)], B = [a1, flat(b1, a1)];
    A.push(cross(...A)); B.push(cross(...B));
    return [0, 1, 2].flatMap(r => [0, 1, 2].map(c => A.reduce((s, v, k) => s + B[k][r] * v[c], 0)));
  };
  const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];

  // ---- Choreography: everything is a function of time ----
  const FINAL_GAP = .35, HEART = [0, 1.235, .31];
  const settle = t => ease(...TIMELINE.settle, t);

  // The hands take turns, as if working clay: while one presses and strokes the sphere, the
  // other lifts off and comes back round. BEAT is the length of one full turn in seconds.
  const BEAT = 3;
  const turnOf = (side, t) => {
    const q = (t - 5.75) / BEAT * 2 * Math.PI + Math.PI / 2 + (side > 0 ? 0 : Math.PI);
    return q + .28 * Math.sin(q); // linger while pressing, hurry back
  };
  // Where a palm is on the sphere: height (up and down) and round (0 = its own side, 90 degrees = the front).
  function stroke(side, t) {
    const q = turnOf(side, t), up = Math.sin(q), forward = -Math.cos(q);
    const front = ease(3.8, 4.9, t), top = ease(2.2, 3.4, t) * (1 - front), sides = 1 - top - front;
    const blend = (a, b, c) => a * sides + b * top + c * front;
    const start = ease(1.4, 2.7, t), done = settle(t);
    let height = blend(.05, .34, .14) + blend(.92, .80, .34) * up;
    let round = blend(.38, .68, .72) + blend(.20, .52, .60) * forward;
    height = mix(mix(-.5, height, start), side * Math.PI / 2, done);
    round = mix(mix(.3, round, start), .3, done);
    const c = Math.cos(height);
    return { out: [side * c * Math.cos(round), Math.sin(height), c * Math.sin(round)], press: .5 + .5 * forward * start, q };
  }
  const heart = t => {
    const busy = ease(1.7, 3, t) * (1 - settle(t)), q = turnOf(1, t);
    return add(HEART, [-.026 * Math.cos(q - .5), .014 * Math.sin(q * 2 - .4) + .006, .012 * Math.sin(q)], busy);
  };
  const orb = t => mix(.02, LOOK.orb, ease(1.5, 4, t)) * (1 - .2 * settle(t));

  // Palm centre, palm direction and finger direction. side: 1 = left hand, -1 = right hand.
  function shape(side, t) {
    const done = settle(t), up = ease(...TIMELINE.lift, t), now = stroke(side, t);
    const late = stroke(side, t - .09); // the wrist trails behind the arm
    const wide = mix(...LOOK.reach, ease(1.8, 4, t)) + .030 * (1 - now.press) * ease(1.7, 2.8, t);
    const centre = add(heart(t), now.out, mix(wide, FINAL_GAP / 2 + .004 * Math.sin(t * 1.5), done));
    const palm = late.out.map(v => -v), high = late.out[1];
    // The fingers carry on in the line of the forearm, so the wrist stays relaxed.
    const elbow = [side * mix(.34, .40, clamp(high)), mix(1.10, 1.36, clamp(high * .5 + .5)), .04];
    const relaxed = flat(sub(centre, elbow), palm), last = flat([-side * .86, .04, .5], palm);
    const fingers = flat(mix3(relaxed, last, done), palm);
    const first = { centre: [side * LOOK.first[0], LOOK.first[1], LOOK.first[2]], palm: unit([-side * .66, .72, -.2]), fingers: unit([side * .02, .38, .92]) };
    const facing = unit(mix3(first.palm, palm, up));
    // Open the arms wide on the way in, as if taking in the whole screen.
    const open = LOOK.embrace * ease(.2, 1.3, t) * (1 - ease(1.5, 2.9, t));
    return { centre: add(mix3(first.centre, centre, up), [side, .45, -.35], open), palm: facing, fingers: flat(mix3(first.fingers, fingers, up), facing),
      high: now.out[1] * up, front: now.out[2] * up, up, q: now.q, cup: up * (1 - done) };
  }

  // ---- Shutter: choosing a page makes the figure reach up and pull that page down like a shutter ----
  const PULL = { raise: [0, .8], drop: [.9, 1.85], top: 1.60, low: 1.0, rail: 14 }; // seconds, metres, pixels
  let pull = null; // { t: when it began, href, panel }
  const since = t => pull ? t - pull.t : -1;
  function hand(side, t) {
    const h = shape(side, t), s = since(t);
    if (s <= 0) return h;
    const k = ease(...PULL.raise, s), d = ease(...PULL.drop, s), m = (a, b) => mix(a, b, k);
    const grip = { centre: [side * mix(.215, .20, d), mix(PULL.top, PULL.low, d), .30 + .05 * Math.sin(d * Math.PI)],
      palm: [0, -.12, -1], fingers: [-side * mix(.50, .93, d), mix(.86, .36, d), 0] };
    const palm = unit(mix3(h.palm, grip.palm, k));
    return { centre: add(mix3(h.centre, grip.centre, k), Z, .07 * Math.sin(k * Math.PI)), palm, fingers: flat(mix3(h.fingers, flat(grip.fingers, grip.palm), k), palm),
      high: m(h.high, mix(.22, -.1, d)), front: m(h.front, mix(.2, .4, d)), up: m(h.up, 1), q: h.q, cup: h.cup * (1 - k), grip: ease(.5, .9, s), raised: k };
  }

  // ---- Skeleton ----
  const { names, parent, rest, tail } = AVATAR;
  const id = Object.fromEntries(names.map((n, i) => [n, i]));
  const bones = new Float32Array(names.length * 8); // a dual quaternion for each bone, so joints keep their volume
  const point = n => rest[id[n]];
  // How each arm and hand is held in the model itself
  const REST = Object.fromEntries([['.L', 1], ['.R', -1]].map(([e, side]) => {
    const S = point('upperarm01' + e), E = point('lowerarm01' + e), T = point('wrist' + e), knuckle = point('finger3-1' + e);
    const fingers = unit(sub(knuckle, T)), across = sub(point('finger2-1' + e), point('finger5-1' + e));
    let palm = flat(cross(fingers, across), fingers);
    if (palm[0] * side > 0) palm = palm.map(v => -v);
    return [side, { upper: unit(sub(E, S)), fore: unit(sub(T, E)), pole: flat(sub(E, S), unit(sub(T, S))), fingers, palm,
      U: Math.hypot(...sub(E, S)), F: Math.hypot(...sub(T, E)), palmAt: Math.hypot(...sub(knuckle, T)) * .72 }];
  }));

  // Two-bone reach from shoulder S to wrist T, bending towards pole.
  function reach(side, S, T, pole) {
    const { U, F, upper, fore, pole: p0 } = REST[side], v = sub(T, S), dir = unit(v), d = Math.min(Math.hypot(...v), U + F - .004);
    pole = flat(pole, dir);
    const c = (U * U + d * d - F * F) / (2 * U * d), elbow = add(add(S, dir, U * c), pole, U * Math.sqrt(Math.max(0, 1 - c * c)));
    const u = unit(sub(elbow, S)), f = unit(sub(add(S, dir, d), elbow));
    return { u, f, upper: align(upper, p0, u, pole), fore: align(fore, p0, f, pole) };
  }
  const quat = m => {
    const t = m[0] + m[4] + m[8];
    let q;
    if (t > 0) q = [m[7] - m[5], m[2] - m[6], m[3] - m[1], 1 + t];
    else if (m[0] > m[4] && m[0] > m[8]) q = [1 + m[0] - m[4] - m[8], m[1] + m[3], m[2] + m[6], m[7] - m[5]];
    else if (m[4] > m[8]) q = [m[1] + m[3], 1 + m[4] - m[0] - m[8], m[5] + m[7], m[2] - m[6]];
    else q = [m[2] + m[6], m[5] + m[7], 1 + m[8] - m[0] - m[4], m[3] - m[1]];
    const l = Math.hypot(...q);
    return q.map(v => v / l);
  };
  const turnBetween = (a, b) => { const x = cross(a, b), l = Math.hypot(...x); return l < 1e-6 ? spin(X, 0) : spin(unit(x), Math.atan2(l, dot(a, b))); };
  const twistOf = (from, to, axis) => { const p = flat(Math.abs(axis[1]) < .8 ? Y : X, axis), m = mul(to, flip(from)), v = flat(turn(m, p), axis); return Math.atan2(dot(cross(p, v), axis), dot(p, v)); };
  const flip = m => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];

  function pose(t) {
    const R = [], P = [], set = {}, arms = {};
    const L = hand(1, t), Q = hand(-1, t), done = settle(t), breath = Math.sin(t * 1.5) * .006;
    const pull = (L.centre[0] + Q.centre[0]) * .9, tilt = (L.centre[1] - Q.centre[1]) * (1 - done);
    const depth = (Q.centre[2] - L.centre[2]) * .8 * (1 - done);
    const spine = mul(spin(Y, pull * .25 + depth * .20), mul(spin(Z, tilt * .085), spin(X, .012 + breath + .05 * (L.front + Q.front - .9) * L.cup)));
    let chain = spin(X, 0);
    for (const n of ['spine04', 'spine03', 'spine02', 'spine01']) set[n] = chain = mul(chain, spine);
    const nod = mix(.16, .02, ease(6.2, 7.6, t));
    for (const n of ['neck01', 'neck02', 'neck03', 'head']) set[n] = chain = mul(chain, mul(spin(Y, pull * .28 - depth * .1), mul(spin(Z, -tilt * .05), spin(X, n === 'head' ? nod : nod * .35))));

    names.forEach((name, i) => {
      const k = parent[i], side = name.endsWith('.L') ? 1 : name.endsWith('.R') ? -1 : 0, part = name.split('.')[0];
      P[i] = k < 0 ? rest[i] : add(P[k], turn(R[k], sub(rest[i], rest[k])));
      R[i] = set[name] || (k < 0 ? spin(X, 0) : R[k]);
      if (!side) return;
      const base = REST[side];
      if (part === 'clavicle') {
        const h = side > 0 ? L : Q, e = side > 0 ? '.L' : '.R';
        R[i] = mul(R[k], mul(spin(Z, side * (-.05 + .16 * Math.max(0, h.high) - .13 * Math.max(0, -h.high))), spin(Y, -side * (.05 + .12 * h.front))));
        const T = add(add(h.centre, h.fingers, -base.palmAt), h.palm, -.018);
        const pole = mix3([side * .62, -.78, -.2], [side, -.12, -.1], clamp(h.high * .9 + h.front * .55));
        // The shoulder follows part of the arm's swing, so solve twice.
        const from = m => add(P[i], turn(m, sub(point('upperarm01' + e), rest[i])));
        let arm = reach(side, from(R[i]), T, pole);
        const swing = turnBetween(turn(R[i], base.upper), arm.u), a = quat(swing), half = Math.acos(Math.min(1, Math.abs(a[3]))) * 2;
        const part1 = half > 1e-4 ? mul(spin(unit(a.slice(0, 3).map(v => v * Math.sign(a[3] || 1))), half * mix(.3, .1, h.raised || 0)), R[i]) : R[i];
        const joint = add(P[i], turn(R[i], sub(point('shoulder01' + e), rest[i])));
        arm = reach(side, add(joint, turn(part1, sub(point('upperarm01' + e), point('shoulder01' + e)))), T, pole);
        const plain = mul(turnBetween(turn(R[i], base.upper), arm.u), R[i]), roll = twistOf(plain, arm.upper, arm.u);
        arms[side] = { h, arm, shoulder: part1, upper1: mul(spin(arm.u, roll * .45), plain) };
        const holding = turn(arm.fore, base.palm), want = flat(h.palm, arm.f), now = flat(holding, arm.f);
        arms[side].wring = Math.atan2(dot(cross(now, want), arm.f), dot(now, want));
        arms[side].hand = align(base.fingers, base.palm, h.fingers, h.palm);
      } else if (arms[side]) {
        const a = arms[side];
        if (part === 'shoulder01') R[i] = a.shoulder;
        else if (part === 'upperarm01') R[i] = a.upper1;
        else if (part === 'upperarm02') R[i] = a.arm.upper;
        else if (part === 'lowerarm01') R[i] = mul(spin(a.arm.f, a.wring * .3), a.arm.fore);
        else if (part === 'lowerarm02') R[i] = mul(spin(a.arm.f, a.wring * .72), a.arm.fore);
        else if (part === 'wrist') R[i] = a.hand;
        else if (part.startsWith('finger')) {
          const n = +part[6] - 2, j = +part[8], along = unit(sub(tail[i], rest[i])), axis = unit(cross(along, base.palm));
          // Fingers wrap the sphere as the hand presses and open as it lifts, little finger last.
          const wrap = a.h.cup * ([.02, .13, .10][j - 1] - .13 * Math.cos(a.h.q - .5 - n * .28) * [.6, 1, .7][j - 1]);
          const wave = .03 * Math.sin(t * 1.7 - n * .7) * (1 - a.h.cup);
          const curl = n < 0 ? [-.02, .04, .06][j - 1] : [-.04, .07, .04][j - 1] + [0, .02, .04, .02][n] + (n < 0 ? wrap * .35 : wrap) + wave - .06 * done + (a.h.grip || 0) * (n < 0 ? .12 : [.22, .42, .34][j - 1]);
          R[i] = mul(R[k], spin(axis, curl));
        }
      }
    });
    names.forEach((_, i) => {
      const q = quat(R[i]), [x, y, z] = sub(P[i], turn(R[i], rest[i])), [a, b, c, w] = q;
      bones.set([...q, .5 * (x * w + y * c - z * b), .5 * (y * w + z * a - x * c), .5 * (z * w + x * b - y * a), -.5 * (x * a + y * b + z * c)], i * 8);
    });
  }

  // ---- Shaders ----
  const NOISE = `
    float hash(vec2 p) { vec3 q = fract(p.xyx * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }`;
  function program(vertex, fragment) {
    const p = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, 'precision highp float;\n' + source);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    const at = {}, u = {};
    for (let i = gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); i--;) { const n = gl.getActiveAttrib(p, i).name; at[n] = gl.getAttribLocation(p, n); }
    for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); }
    return { p, at, u };
  }

  const body = program(`
    attribute vec3 position, normal; attribute vec4 joint, weight; attribute vec2 limbs;
    uniform vec4 bones[${names.length * 2}]; uniform mat4 camera; uniform vec3 lo, span;
    varying vec3 P, N; varying float hold, sleeve;
    void main() {
      vec3 p = lo + position * span;
      vec4 r = vec4(0.), d = vec4(0.), first = bones[int(joint.x + .5) * 2];
      for (int i = 0; i < 4; i++) {
        int b = int(joint[i] + .5) * 2; float w = weight[i] * (dot(first, bones[b]) < 0. ? -1. : 1.);
        r += w * bones[b]; d += w * bones[b + 1];
      }
      float l = length(r); r /= l; d /= l;
      P = p + 2. * cross(r.xyz, cross(r.xyz, p) + r.w * p) + 2. * (r.w * d.xyz - d.w * r.xyz + cross(r.xyz, d.xyz));
      N = normal + 2. * cross(r.xyz, cross(r.xyz, normal) + r.w * normal);
      hold = limbs.x; sleeve = limbs.y;
      gl_Position = camera * vec4(P, 1.);
    }`, `
    varying vec3 P, N; varying float hold, sleeve;
    uniform vec3 eye, light, palms[2]; uniform float power, show, reveal, calm, edge;
    void main() { // white porcelain with a satin finish
      if (gl_FragCoord.y > edge && hold < .5) discard; // only the gripping hands show in front of the shutter
      if (sleeve < .02) discard;
      vec3 n = normalize(N), v = normalize(eye - P), l = light - P, r = reflect(-v, n);
      float d2 = dot(l, l), nv = max(dot(n, v), 0.); l = normalize(l);
      vec3 key = normalize(vec3(-.50, .72, .52));
      float k = max((dot(n, key) + .3) / 1.3, 0.);
      vec3 c = vec3(1., .985, .96) * k * k * 1.40;
      c += vec3(.62, .72, .90) * (.17 + .09 * n.y + .34 * max(dot(n, normalize(vec3(.9, .15, .2))), 0.));
      c += vec3(.95, .55, .40) * .05 * smoothstep(.0, .35, k) * smoothstep(.7, .35, k); // light inside the clay
      vec3 glow = vec3(1., .74, .46) * power / (.022 + d2) * .017;
      c += glow * max((dot(n, l) + .3) / 1.3, 0.);
      c *= vec3(.95, .94, .92);
      // Studio lamps, blurred by the satin surface. Raise SHEEN for a glossier figure.
      const float SHEEN = .62;
      float gloss = .05 + .95 * pow(1. - nv, 5.);
      float lamp = smoothstep(.62, 1., dot(r, key)) * 1.1;
      lamp += smoothstep(.32, .0, abs(r.x - .80)) * smoothstep(-.8, .1, r.y) * smoothstep(1., .2, r.y) * .5;
      lamp += .35 * smoothstep(.1, .9, r.y);
      float glint = pow(max(dot(r, key), 0.), 26.) * .75 + pow(max(dot(r, normalize(vec3(.78, .30, .55))), 0.), 34.) * .30; // the glaze
      c += (lamp * (gloss + .10) + glint + glow * pow(max(dot(r, l), 0.), 14.) * .45) * SHEEN;
      c += vec3(.75, .84, 1.) * pow(1. - nv, 3.) * max(dot(n, normalize(vec3(.2, .7, -.6))) + .25, 0.) * .55;
      c *= 1. - .86 * calm * exp(-pow((P.y - light.y) / .088, 4.)); // the name sits in shadow
      c = 1. - exp(-c * 1.75);
      float near = min(distance(P, palms[0]), distance(P, palms[1]));
      float seen = smoothstep(reveal, reveal * .45, near);
      gl_FragColor = vec4(c, seen * sleeve * show);
    }`);

  const air = program(`attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`, NOISE + `
    uniform vec2 size, spot; uniform float radius, power, flash, time, back;
    void main() {
      vec2 q = (gl_FragCoord.xy - spot) / size.y; float d = length(q);
      vec3 c;
      if (back > .5) {
        vec2 s = gl_FragCoord.xy / size;
        c = mix(vec3(.010, .011, .014), vec3(.030, .033, .041), smoothstep(0., 1., s.y));
        float mist = noise(q * 2.4 + vec2(time * .05, -time * .04)) * .6 + noise(q * 6. - time * .06) * .4;
        c += vec3(.20, .13, .08) * exp(-d * 2.8) * (.2 + mist) * power * .8;
        c += vec3(.055, .065, .085) * exp(-length(q - vec2(0., .2)) * 2.6);
      } else {
        float a = atan(q.y, q.x), shell = d / radius;
        float flow = noise(vec2(cos(a + time * .7), sin(a + time * .7)) * 2.6 + time * .6);
        c = vec3(1., .62, .30) * (exp(-d * 13.) * .16 + exp(-shell * shell * 1.6) * .10) * power;
        c += vec3(1., .80, .52) * exp(-pow((shell - 1.) * (9. + 7. * flow), 2.)) * (.5 + .7 * flow) * power * (1. - flash) * .55;
        c += vec3(1., .78, .52) * flash * (1. - flash) * 4. * exp(-d * 5.) * .55;
      }
      gl_FragColor = vec4(c + (hash(gl_FragCoord.xy) - .5) / 160., 1.);
    }`);

  const COUNT = 7000;
  const dust = program(`
    attribute vec4 seed; attribute vec2 target;
    uniform mat4 camera; uniform vec3 centre; uniform float time, radius, gather, form, px, fade, lit;
    varying float bright;
    void main() {
      float z = seed.x * 2. - 1., a = seed.y * 6.2832 + time * (1.1 + seed.z * 1.6);
      vec3 ball = vec3(sqrt(1. - z * z) * cos(a), z, sqrt(1. - z * z) * sin(a));
      float tilt = seed.w * 6.2832; // each grain has its own orbit
      ball.yz = mat2(cos(tilt), sin(tilt), -sin(tilt), cos(tilt)) * ball.yz;
      float near = clamp(gather * 1.7 - seed.z * .7, 0., 1.); near = near * near * (3. - 2. * near);
      float far = .55 + seed.w * .9;
      vec3 p = centre + ball * mix(far, radius * (.82 + .25 * seed.z), near);
      float f = clamp(form * 1.6 - seed.w * .6, 0., 1.); f = 1. - pow(1. - f, 3.);
      vec3 goal = centre + vec3(target, .02);
      p = mix(p, goal, f) + ball * sin(f * 3.1416) * .05 + ball * .002 * f;
      gl_Position = camera * vec4(p, 1.);
      bright = mix(.06 + .80 * near, .95, f) * (.45 + .55 * sin(time * 3. + seed.y * 40.)) * mix(1., fade, f) * lit;
      gl_PointSize = px * mix(1. + 1.8 * seed.z * seed.z, 1.7, f) / gl_Position.w * 2.2;
    }`, `
    varying float bright;
    void main() { float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(1., .70, .36) * bright * .75 * smoothstep(1., .1, d), 1.); }`);

  const silk = program(`attribute vec3 position; attribute vec2 uv; uniform mat4 camera; varying vec2 q;
    void main() { q = uv; gl_Position = camera * vec4(position, 1.); }`, NOISE + `
    varying vec2 q; uniform float power, time;
    void main() {
      float thread = noise(vec2(q.y * 22., q.x * 2.5 - time * 1.4)), edge = smoothstep(0., .12, q.y) * smoothstep(1., .88, q.y);
      vec3 c = mix(vec3(1., .82, .58), vec3(.55, .62, .80), smoothstep(0., .8, q.x));
      gl_FragColor = vec4(c * pow(1. - q.x, 1.8) * smoothstep(0., .08, q.x) * edge * (.12 + thread * thread * .85) * power, 1.);
    }`);

  // ---- Buffers ----
  const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
  const buffer = (data, type = gl.ARRAY_BUFFER, use = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(type, b); gl.bufferData(type, data, use); return b; };
  const bind = (loc, b, n, type = gl.FLOAT, norm = false, stride = 0, offset = 0) => {
    if (loc === undefined) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, type, norm, stride, offset);
  };
  // Vertex data is padded to 4 bytes, which graphics cards need to read it quickly.
  const pad = (source, n, Type) => { const out = new Type(AVATAR.count * 4); for (let i = 0; i < AVATAR.count; i++) for (let k = 0; k < n; k++) out[i * 4 + k] = source[i * n + k]; return out; };
  const mesh = {
    position: buffer(pad(new Uint16Array(bytes(AVATAR.position)), 3, Uint16Array)),
    normal: buffer(pad(new Int16Array(bytes(AVATAR.normal)), 3, Int16Array)),
    joint: buffer(new Uint8Array(bytes(AVATAR.joint))), weight: buffer(new Uint8Array(bytes(AVATAR.weight))),
    limbs: (() => { // how much each point belongs to a gripping hand (thumbs stay behind the shutter), and to a visible arm
      const J = new Uint8Array(bytes(AVATAR.joint)), w = new Uint8Array(bytes(AVATAR.weight)), out = new Float32Array(AVATAR.count * 2);
      [/^(wrist|metacarpal|finger[2-5])/, /arm|wrist|metacarpal|finger/].forEach((kind, n) => {
        const on = names.map(name => kind.test(name));
        for (let i = 0; i < J.length; i++) if (on[J[i]]) out[(i >> 2) * 2 + n] += w[i] / 255;
      });
      // The upper arm fades out towards the shoulder.
      const at = new Uint16Array(bytes(AVATAR.position)), S = point('upperarm01.L'), { upper, U } = REST[1];
      for (let i = 0; i < AVATAR.count; i++) {
        const p = [0, 1, 2].map(k => AVATAR.lo[k] + at[i * 3 + k] / 65535 * AVATAR.span[k]), x = clamp((dot(sub([Math.abs(p[0]), p[1], p[2]], S), upper) / U - .2) / .6);
        out[i * 2 + 1] *= x * x * (3 - 2 * x);
      }
      return buffer(out);
    })(),
  };
  const faces = new Uint16Array(bytes(AVATAR.index)), index = buffer(faces, gl.ELEMENT_ARRAY_BUFFER);
  const screen = buffer(new Float32Array([-1, -1, 3, -1, -1, 3]));
  const seeds = buffer(Float32Array.from({ length: COUNT * 4 }, Math.random));
  const targets = buffer(new Float32Array(COUNT * 2), gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW);
  const STEPS = 40, ribbon = new Float32Array(STEPS * 2 * 5), ribbons = buffer(ribbon, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW);

  // ---- Camera and layout ----
  let W, H, ratio, camera, eye, perMetre, finalScale, lookX = 0, lookY = 0, aimX = 0, aimY = 0;
  const FOCAL = 1 / Math.tan(LOOK.lens), DEPTH = HEART[2];
  // Close on the hands, back to see the whole figure, then in again for the name.
  // Returns the metres visible from top to bottom, and the height looked at.
  function shot(t) {
    const back = ease(...LOOK.back, t), close = ease(5.4, 8, t), [a, b, c] = LOOK.frames.map(([tall, wide, height]) => [Math.max(tall, wide * H / W), height]);
    const now = [0, 1].map(n => mix(mix(a[n], b[n], back), c[n], close)), s = since(t);
    if (s <= 0) return now;
    // Make room for the raised hands, then let them travel out through the bottom of the screen.
    const tall = Math.max(.66, .63 * H / W), k = ease(...PULL.raise, s), d = ease(...PULL.drop, s);
    return [mix(now[0], tall, k), mix(now[1], mix(1.36, PULL.low + tall / 2 + .15, d), k)];
  }
  function aim(t) {
    const [tall, height] = shot(t), away = tall / 2 * FOCAL + .25, look = [0, height, .2];
    eye = [lookX * tall * .16, height + .02 - lookY * tall * .07, away];
    perMetre = H / 2 * FOCAL / (away - DEPTH);
    const f = unit(sub(look, eye)), r = unit(cross(f, Y)), u = cross(r, f), n = .1, far = 20;
    const A = (far + n) / (n - far), B = 2 * far * n / (n - far), sx = FOCAL * H / W;
    camera = new Float32Array([
      r[0] * sx, u[0] * FOCAL, -f[0] * A, f[0], r[1] * sx, u[1] * FOCAL, -f[1] * A, f[1], r[2] * sx, u[2] * FOCAL, -f[2] * A, f[2],
      -dot(r, eye) * sx, -dot(u, eye) * FOCAL, dot(f, eye) * A + B, -dot(f, eye)]);
  }
  const toScreen = p => {
    const m = camera, w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
    return [(.5 + .5 * (m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w) * W, (.5 + .5 * (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w) * H];
  };

  function layout() {
    W = innerWidth; H = innerHeight; ratio = Math.min(devicePixelRatio || 1, 1.75);
    canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio);
    aim(TIMELINE.end); finalScale = perMetre;
    // Size the name to the space between the hands, then give every grain a place in it.
    const text = title.textContent.trim(), c = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const font = px => `300 ${px}px Unbounded, "Malgun Gothic", sans-serif`;
    c.font = font(100);
    const px = Math.min(perMetre * .20, Math.min(perMetre * .62, W * .9) / c.measureText(text).width * 100);
    title.style.fontSize = px + 'px';
    const w = c.canvas.width = Math.ceil(c.measureText(text).width * px / 100 + 8), h = c.canvas.height = Math.ceil(px * 1.5);
    c.font = font(px); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = '#fff';
    const m = c.measureText(text), asc = m.fontBoundingBoxAscent, desc = m.fontBoundingBoxDescent;
    c.fillText(text, w / 2, h / 2 + (asc - desc) / 2);
    const data = c.getImageData(0, 0, w, h).data, spots = [];
    for (let i = 3; i < data.length; i += 4) if (data[i] > 130) spots.push((i - 3) / 4);
    const out = new Float32Array(COUNT * 2);
    for (let i = 0; i < COUNT && spots.length; i++) {
      const s = spots[Math.floor(Math.random() * spots.length)];
      out[i * 2] = (s % w + Math.random() - w / 2) / perMetre; out[i * 2 + 1] = (h / 2 - Math.floor(s / w) - Math.random()) / perMetre;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, targets); gl.bufferData(gl.ARRAY_BUFFER, out, gl.DYNAMIC_DRAW);
  }

  // ---- Draw ----
  function draw(t) {
    aim(t); pose(t);
    const s = since(t), raised = ease(...PULL.raise, s), lit = 1 - ease(0, .6, s); // the light goes out as the hands leave it
    const c = heart(t), done = settle(t), form = clamp((t - TIMELINE.name) / 1.1) * lit, named = ease(TIMELINE.name + .6, TIMELINE.name + 1.3, t) * lit;
    const power = lit * ease(1.4, 3.9, t) * mix(1 + .12 * Math.sin(t * 7) * (1 - done), 1.15 + .06 * Math.sin(t * 1.5), done), flash = clamp((t - TIMELINE.name) / .9);
    const [sx, sy] = toScreen(c);
    gl.viewport(0, 0, canvas.width, canvas.height);
    // Height of the shutter's lower edge on screen. It comes down to meet the hands, then follows them.
    const edge = s > 0 ? mix(H * 1.1, toScreen(add(mix3(hand(1, t).centre, hand(-1, t).centre, .5), Y, -.004))[1], ease(.35, .85, s)) : H * 2;
    gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);

    const below = Math.max(0, Math.min(canvas.height, Math.round(edge * ratio))), behind = on => { // draw only below the edge
      if (s > 0 && on) { gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, canvas.width, below); } else gl.disable(gl.SCISSOR_TEST);
    };
    const wash = back => {
      gl.useProgram(air.p); bind(air.at.p, screen, 2);
      gl.uniform2f(air.u.size, canvas.width, canvas.height); gl.uniform2f(air.u.spot, sx * ratio, sy * ratio);
      gl.uniform1f(air.u.radius, orb(t) * perMetre / H); gl.uniform1f(air.u.power, back ? power : power * mix(1, .3, form));
      gl.uniform1f(air.u.flash, flash); gl.uniform1f(air.u.time, t); gl.uniform1f(air.u.back, back ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    behind(true); wash(true); behind(false);

    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(body.p);
    bind(body.at.position, mesh.position, 3, gl.UNSIGNED_SHORT, true, 8); bind(body.at.normal, mesh.normal, 3, gl.SHORT, true, 8);
    bind(body.at.joint, mesh.joint, 4, gl.UNSIGNED_BYTE); bind(body.at.weight, mesh.weight, 4, gl.UNSIGNED_BYTE, true);
    bind(body.at.limbs, mesh.limbs, 2); gl.uniform1f(body.u.edge, edge * ratio);
    gl.uniform4fv(body.u.bones, bones); gl.uniformMatrix4fv(body.u.camera, false, camera);
    gl.uniform3fv(body.u.lo, AVATAR.lo); gl.uniform3fv(body.u.span, AVATAR.span);
    gl.uniform3fv(body.u.eye, eye); gl.uniform3fv(body.u.light, c);
    gl.uniform1f(body.u.power, power * (1 + .6 * flash * (1 - flash) * 4)); gl.uniform1f(body.u.calm, named); gl.uniform1f(body.u.show, Math.max(ease(0, .9, t), raised));
    gl.uniform1f(body.u.reveal, mix(.25, 1.6, Math.max(ease(5.5, 8.2, t), raised))); gl.uniform3fv(body.u.palms, [...hand(1, t).centre, ...hand(-1, t).centre]);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index);
    // Depth first, so a half-transparent arm does not show its own inside.
    gl.colorMask(false, false, false, false);
    gl.drawElements(gl.TRIANGLES, faces.length, gl.UNSIGNED_SHORT, 0);
    gl.colorMask(true, true, true, true); gl.depthFunc(gl.LEQUAL);
    // Paint each pixel once only.
    gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR);
    gl.drawElements(gl.TRIANGLES, faces.length, gl.UNSIGNED_SHORT, 0);
    gl.disable(gl.STENCIL_TEST);

    behind(true); gl.depthMask(false); gl.blendFunc(gl.ONE, gl.ONE);
    // Silk that trails behind each hand
    gl.useProgram(silk.p);
    gl.uniformMatrix4fv(silk.u.camera, false, camera); gl.uniform1f(silk.u.time, t);
    gl.uniform1f(silk.u.power, ease(1.6, 2.6, t) * .8 * lit * (1 - ease(TIMELINE.settle[1] - .2, TIMELINE.settle[1] + .7, t)));
    for (const side of [1, -1]) {
      for (let i = 0; i < STEPS; i++) {
        const h = hand(side, t - i * .032), across = cross(h.fingers, h.palm), tip = add(h.centre, h.fingers, .07);
        [-1, 1].forEach((e, k) => ribbon.set([...add(tip, across, e * .055), i / (STEPS - 1), k], (i * 2 + k) * 5));
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, ribbons); gl.bufferData(gl.ARRAY_BUFFER, ribbon, gl.DYNAMIC_DRAW);
      bind(silk.at.position, ribbons, 3, gl.FLOAT, false, 20); bind(silk.at.uv, ribbons, 2, gl.FLOAT, false, 20, 12);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, STEPS * 2);
    }
    gl.useProgram(dust.p);
    bind(dust.at.seed, seeds, 4); bind(dust.at.target, targets, 2);
    gl.uniformMatrix4fv(dust.u.camera, false, camera); gl.uniform3fv(dust.u.centre, c);
    for (const [n, v] of Object.entries({ time: t, radius: orb(t), gather: ease(1.3, 3.9, t) * mix(.45, 1, lit), form, lit, px: ratio * Math.max(1, H / 850) * .293 * FOCAL, fade: 1 - named * .75 })) gl.uniform1f(dust.u[n], v);
    gl.drawArrays(gl.POINTS, 0, COUNT);
    gl.disable(gl.DEPTH_TEST);
    wash(false);

    if (s > 0) {
      pull.panel.style.transform = `translateY(${Math.min(0, -edge - PULL.rail)}px)`;
      pull.panel.style.setProperty('--slats', clamp(edge / H * 3)); // the slats smooth out into the page
      [1, -1].forEach(side => pull.panel.style.setProperty(side > 0 ? '--left' : '--right', toScreen(hand(side, t).centre)[0] + 'px'));
      if (s > PULL.drop[1]) leave();
    }
    title.style.opacity = named;
    title.style.transform = `translate(${sx}px, ${H - sy}px) translate(-50%, -50%) scale(${perMetre / finalScale})`;
  }

  // ---- Page changes ----
  // The shutter carries the chosen page itself, so when it is fully down the real page takes over unnoticed.
  const links = [...document.querySelectorAll('nav a:not([aria-current])')], panels = {};
  function shutter(href) { // made on hover, so the page is ready by the time it is pulled
    if (panels[href]) return panels[href];
    const panel = document.createElement('div'), page = document.createElement('iframe');
    panel.className = 'shutter'; panel.inert = true; panel.setAttribute('aria-hidden', 'true');
    page.src = href; page.tabIndex = -1;
    panel.append(page); document.body.append(panel);
    return panels[href] = panel;
  }
  function leave() {
    if (pull.left) return;
    pull.left = true; location.href = pull.href;
  }
  function drawShutter(href) {
    pull = { t: clock(performance.now()), href, panel: shutter(href) };
    document.body.classList.add('closing'); play();
    setTimeout(() => pull && leave(), 4000); // never leave a click unanswered
  }
  for (const a of links) {
    const ready = () => { if (!still.matches) shutter(a.href); };
    a.addEventListener('pointerenter', ready); a.addEventListener('focus', ready);
    a.addEventListener('click', e => {
      if (still.matches || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; // new tabs work as usual
      e.preventDefault();
      if (!pull) drawShutter(a.href);
    });
  }
  addEventListener('pageshow', e => { // the Back button can bring this page back exactly as it was left
    if (!e.persisted || !pull) return;
    pull.panel.style.transform = ''; pull = null;
    document.body.classList.remove('closing'); start = performance.now() - TIMELINE.end * 1000;
  });

  // ---- Run ----
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let start = performance.now(), last = start, running = false;
  // Coming back from another page goes straight to the name. A reload plays it all again.
  try {
    const reload = performance.getEntriesByType('navigation')[0]?.type === 'reload';
    if (sessionStorage.getItem('conjured') && !reload) start -= TIMELINE.end * 1000;
    sessionStorage.setItem('conjured', '1');
  } catch { /* storage can be blocked; then the intro simply plays */ }
  const clock = now => (now - start) / 1000;
  function frame(now) {
    if (still.matches) { running = false; draw(TIMELINE.end); return; }
    const k = 1 - Math.exp(-Math.min(.05, (now - last) / 1000) * 2.5);
    last = now; lookX += (aimX - lookX) * k; lookY += (aimY - lookY) * k;
    draw(clock(now));
    requestAnimationFrame(frame);
  }
  const play = () => { if (!running) { running = true; requestAnimationFrame(frame); } };
  addEventListener('pointermove', e => { aimX = e.clientX / W * 2 - 1; aimY = e.clientY / H * 2 - 1; });
  canvas.addEventListener('click', () => { start = performance.now(); play(); });
  addEventListener('resize', () => { layout(); play(); });
  still.addEventListener('change', play);
  document.body.classList.add('drawn');
  layout(); play();
  document.fonts.load('300 100px Unbounded').then(() => { layout(); play(); });
})();
