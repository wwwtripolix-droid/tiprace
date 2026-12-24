// العالم: مسار الطريق، الأرض، البحر، المباني والمعالم.
// كل شيء يوضع بإحداثيين: s المسافة على الطريق بالمتر، و d البعد الجانبي (موجب = جهة البحر).
// الألوان تُكتب كما تُرى (sRGB) وتُحسب الإضاءة خطيًا
{ const old = THREE.Color.prototype.set; THREE.Color.prototype.set = function (v) { old.call(this, v); if (typeof v === 'number' || typeof v === 'string') this.convertSRGBToLinear(); return this; }; }
const FINISH = 6000, S0 = -900, S1 = 7000, STEP = 4, CH = 350;
const rnd = (seed => () => ((seed = Math.imul(seed ^ seed >>> 15, 2246822519) + 0x9e3779b9 | 0) >>> 0) / 4294967296)(77);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

/* ---------- المسار ---------- */
// [بداية، نهاية، انحناء] موجب = يمين
const BENDS = [[250, 750, 1/520], [900, 1450, -1/600], [1650, 2100, 1/420], [2350, 2900, -1/560], [3050, 3500, 1/380], [3750, 4250, -1/520], [4400, 4900, 1/440], [5050, 5600, -1/600]];
const HILLS = [[2350, 260, 3], [3240, 240, 4]];
const NP = (S1 - S0) / STEP + 2, TX = new Float32Array(NP), TZ = new Float32Array(NP), TH = new Float32Array(NP), TK = new Float32Array(NP), TY = new Float32Array(NP);
{ let x = 0, z = 0, h = 0;
  for (let i = 0; i < NP; i++) { const s = S0 + i * STEP; let k = 0, y = 0;
    for (const [a, b, c] of BENDS) if (s > a && s < b) k = c * Math.min(1, smooth((s - a) / 120), smooth((b - s) / 120));
    for (const [c, w, H] of HILLS) if (Math.abs(s - c) < w) y = H * (0.5 + 0.5 * Math.cos(Math.PI * (s - c) / w));
    TX[i] = x; TZ[i] = z; TH[i] = h; TK[i] = k; TY[i] = y; h += k * STEP; x += Math.sin(h) * STEP; z -= Math.cos(h) * STEP; } }
// DIR=-1: السير بالعكس (إلى الشط). الإحداثيات نفسها تنقلب فتعمل بقية اللعبة كما هي
let DIR = 1;
const at = (A, s) => { if (DIR < 0) s = FINISH - s; const f = clamp((s - S0) / STEP, 0, NP - 1.001), i = f | 0; const v = A[i] + (A[i + 1] - A[i]) * (f - i); return DIR < 0 ? (A === TH ? v + Math.PI : A === TK ? -v : v) : v; };
const shore = s => 118 * Math.min(smooth((s - 4470) / 130), smooth((5960 - s) / 130)); // اليابسة أعرض عند البركيجو
function groundY(s, d) { const y = at(TY, s); if (DIR < 0) { d = -d; s = FINISH - s; }
  if (d < -20) return lerp(y, 0, smooth((-20 - d) / 15));
  if (d > 19) return d < 36 ? lerp(y, 0, smooth((d - 19) / 15)) : lerp(0, -3, smooth((d - 36 - shore(s)) / 44));
  return y; }
function P(s, d, up = 0) { const h = at(TH, s); return [at(TX, s) + Math.cos(h) * d, groundY(s, d) + up, at(TZ, s) + Math.sin(h) * d]; }
function PA(s, d, y) { const p = P(s, d); p[1] = y; return p; }

/* ---------- مجمّع المجسمات ---------- */
class Batch {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; }
  tri(a, b, c, col, ua = [0, 0], ub = [0, 0], uc = [0, 0]) {
    const x1 = b[0]-a[0], y1 = b[1]-a[1], z1 = b[2]-a[2], x2 = c[0]-a[0], y2 = c[1]-a[1], z2 = c[2]-a[2];
    let nx = y1*z2 - z1*y2, ny = z1*x2 - x1*z2, nz = x1*y2 - y1*x2; const l = Math.hypot(nx, ny, nz) || 1; nx/=l; ny/=l; nz/=l;
    this.p.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) { this.n.push(nx, ny, nz); this.c.push(...col); } this.u.push(...ua, ...ub, ...uc); }
  quad(a, b, c, d, col, u0 = 0, v0 = 0, u1 = 0, v1 = 0) { this.tri(a, b, c, col, [u0, v0], [u1, v0], [u1, v1]); this.tri(a, c, d, col, [u0, v0], [u1, v1], [u0, v1]); }
  geo() { const g = new THREE.BufferGeometry(), f = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); f('position', this.p, 3); f('normal', this.n, 3); f('uv', this.u, 2); f('color', this.c, 3); return g; }
}
const hex = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const W1 = [1, 1, 1];
const chunks = new Map();
const bat = (m, s) => { const k = m + '|' + Math.floor(s / CH); let b = chunks.get(k); if (!b) chunks.set(k, b = new Batch()); return b; };
// إطار محلي: x يمين، y أعلى، z نحو اللاعب
function frame(s, d, yaw = 0, y) { const o = P(s, d), t = at(TH, s) + yaw, fx = Math.sin(t), fz = -Math.cos(t), rx = Math.cos(t), rz = Math.sin(t); if (y !== undefined) o[1] = y;
  const f = (x, yy, z) => [o[0] + rx*x - fx*z, o[1] + yy, o[2] + rz*x - fz*z]; f.s = s; return f; }
function prism(b, f, poly, y0, y1, col, o = {}) { const T = o.T || 14, k = o.top ?? 1, ox = o.ox || 0, oz = o.oz || 0; let u = 0;
  const top = poly.map(([x, z]) => [x*k + ox, z*k + oz]);
  poly.forEach(([x, z], i) => { const j = (i + 1) % poly.length, [x2, z2] = poly[j], L = Math.hypot(x2 - x, z2 - z);
    b.quad(f(x, y0, z), f(x2, y0, z2), f(top[j][0], y1, top[j][1]), f(top[i][0], y1, top[i][1]), col, u, y0/T, u + L/T, y1/T); u += L/T; });
  if (k > 0.02 && !o.open) for (let i = 1; i < top.length - 1; i++) b.tri(f(top[0][0], y1, top[0][1]), f(top[i][0], y1, top[i][1]), f(top[i+1][0], y1, top[i+1][1]), o.roof || col); }
const rect = (w, d, x = 0, z = 0) => [[x - w/2, z + d/2], [x + w/2, z + d/2], [x + w/2, z - d/2], [x - w/2, z - d/2]];
const ngon = (n, r, x = 0, z = 0) => Array.from({ length: n }, (_, i) => { const a = -i / n * 6.2832; return [x + Math.cos(a) * r, z + Math.sin(a) * r]; });
function ribbon(m, s0, s1, d0, d1, col, o = {}) { const st = o.step || 10, T = o.T || 10;
  for (let s = s0; s < s1; s += st) { const e = Math.min(s1, s + st), b = bat(m, s), u = o.up || 0, u2 = o.up2 ?? u;
    b.quad(P(s, d0, u), P(s, d1, u2), P(e, d1, u2), P(e, d0, u), col, 0, s/T, o.U ?? (d1 - d0)/T, e/T); } }
function wall(m, s0, s1, d, y0, y1, col, face, st = 10) { for (let s = s0; s < s1; s += st) { const e = s + st, b = bat(m, s);
  face > 0 ? b.quad(P(s, d, y0), P(e, d, y0), P(e, d, y1), P(s, d, y1), col, s/4, 0, e/4, 1) : b.quad(P(e, d, y0), P(s, d, y0), P(s, d, y1), P(e, d, y1), col, s/4, 0, e/4, 1); } }

/* ---------- الخامات ---------- */
function cv(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.encoding = THREE.sRGBEncoding; return t; }
function noise(g, w, h, n, cols, r = 2) { for (let i = 0; i < n; i++) { g.fillStyle = cols[rnd() * cols.length | 0]; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * r, 1 + rnd() * r); } }
function asphalt(g, w, h, n) { const b = g.createImageData(w, h), D = b.data; for (let i = 0; i < w * h; i++) { const v = 66 + (rnd() + rnd() - 1) * 30 + (rnd() < .025 ? 32 : 0); D[i*4] = v; D[i*4+1] = v * 1.005; D[i*4+2] = v * 1.02; D[i*4+3] = 255; } g.putImageData(b, 0, 0); for (let i = 0; i < n; i++) { const x = rnd() * w, y = rnd() * h, r = 30 + rnd() * 110, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, rnd() < .5 ? '#0000001c' : '#ffffff12'); q.addColorStop(1, '#0000'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); } }
const texRoad = cv(1024, 1024, (g, w, h) => { asphalt(g, w, h, 26); const X = m => m / 12.5 * w; for (const m of [1.55, 3.05, 5.35, 6.85, 9.1, 10.6]) { const q = g.createLinearGradient(X(m) - 38, 0, X(m) + 38, 0); q.addColorStop(0, '#0000'); q.addColorStop(.5, '#0d0d0f4a'); q.addColorStop(1, '#0000'); g.fillStyle = q; g.fillRect(X(m) - 38, 0, 76, h); }
  g.strokeStyle = '#17181a90'; g.lineWidth = 3; for (let i = 0; i < 4; i++) { let x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) g.lineTo(x += (rnd() - .5) * 60, y += rnd() * 40); g.stroke(); }
  g.fillStyle = '#dcdad2'; g.fillRect(X(.35), 0, 11, h); g.fillRect(X(11.9), 0, 11, h); for (const m of [4.25, 7.95]) g.fillRect(X(m) - 6, 0, 12, h * .36); for (let i = 0; i < 900; i++) { g.fillStyle = '#3c3d3f66'; const m = [.4, 11.95, 4.25, 7.95][rnd() * 4 | 0]; g.fillRect(X(m) - 7 + rnd() * 16, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 4); } });
const texKerb = cv(64, 128, (g) => { g.fillStyle = '#e2b53a'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#2b2a28'; g.fillRect(0, 64, 64, 64); });
const texGrass = cv(256, 256, (g, w, h) => { g.fillStyle = '#4f9a3c'; g.fillRect(0, 0, w, h); noise(g, w, h, 6000, ['#5cab46', '#458a35', '#6bb552'], 3); });
const texSand = cv(256, 256, (g, w, h) => { g.fillStyle = '#d3b48c'; g.fillRect(0, 0, w, h); noise(g, w, h, 5000, ['#dcc09a', '#c7a67d', '#e0c8a4'], 3); });
const texPave = cv(128, 128, (g, w, h) => { g.fillStyle = '#c6b49c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a99882'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.strokeRect(-1, i * 32, 130, 32); g.strokeRect(i * 32, -1, 32, 130); } });
const texSea = cv(512, 512, (g, w, h) => { g.fillStyle = '#c8d8da'; g.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { g.strokeStyle = rnd() < .5 ? '#ffffff77' : '#8fb0b655'; g.lineWidth = 1 + rnd() * 3; const x = rnd() * w, y = rnd() * h, l = 15 + rnd() * 60; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l/2, y - 6, x + l, y); g.stroke(); } });
function windows(style) { const em = document.createElement('canvas'); em.width = em.height = 512; const e = em.getContext('2d'); e.fillStyle = '#000'; e.fillRect(0, 0, 512, 512);
  const map = cv(512, 512, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512); noise(g, 512, 512, 1500, ['#f2f0ea', '#e9e5dc'], 4);
    const n = 8, c = 64; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = i * c, y = j * c, W = style === 'tiny' ? 25 : style === 'glass' ? 58 : style === 'flat' ? 34 : 26, H = style === 'tiny' ? 25 : style === 'glass' ? 50 : 38, ox = (c - W) / 2 + (style === 'glass' ? 0 : 0), oy = 14;
      g.fillStyle = ['#3d5663', '#48636f', '#33495a', '#587582'][rnd() * 4 | 0]; g.fillRect(x + ox, y + oy - (style === 'glass' ? 8 : 0), W, H);
      if (style === 'flat') { g.fillStyle = '#0003'; g.fillRect(x + ox - 6, y + oy + H - 4, W + 12, 3); g.fillStyle = '#d8d2c6'; g.fillRect(x + ox - 6, y + oy + H - 14, W + 12, 10); }
      if (rnd() < (style === 'glass' ? .3 : .42)) { e.fillStyle = ['#ffd58a', '#ffe7b8', '#ffbf6b', '#cfe6ff'][rnd() * 4 | 0]; e.globalAlpha = .55 + rnd() * .45; e.fillRect(x + ox, y + oy - (style === 'glass' ? 8 : 0), W, H); e.globalAlpha = 1; } } });
  const et = new THREE.CanvasTexture(em); et.wrapS = et.wrapT = THREE.RepeatWrapping; et.encoding = THREE.sRGBEncoding; return [map, et]; }
const texDiag = cv(256, 1024, (g, w, h) => { g.fillStyle = '#8f8d92'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) { g.fillStyle = (x + y) % 16 ? '#7b797f' : '#a09ea3'; g.fillRect(x + 1, y + 1, 5, 5); } g.strokeStyle = '#2f6f70'; for (const [a, b, l] of [[70, 60, 20], [150, 95, 16], [60, 260, 14], [330, 470, 22], [560, 400, 16], [690, 640, 24], [740, 690, 12], [880, 930, 18]]) { g.lineWidth = l; g.beginPath(); g.moveTo(0, a); g.lineTo(w, b); g.stroke(); } g.lineWidth = 12; for (const x of [150, 205]) { g.beginPath(); g.moveTo(x + 70, 0); g.lineTo(x - 130, 330); g.stroke(); } });
const texTeal = cv(256, 1024, (g, w, h) => { g.fillStyle = '#2f8078'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 12) { g.fillStyle = ['#37897f', '#2b766f', '#3f9489', '#2a6f70'][rnd() * 4 | 0]; g.fillRect(x + 1, y + 2, 10, 13); } });
const glowTex = cv(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, '#fff'); r.addColorStop(.25, '#ffffff80'); r.addColorStop(1, '#fff0'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });

// لوحات الطريق في خامة واحدة
const SIGNS = [['طرابلس ترحب بكم', '#b3312a', '#fff'], ['طريق الشط', '#12507a', '#fff'], ['ذات العماد   ↑', '#0f6b4b', '#fff'], ['السندباد   ↑', '#0f6b4b', '#fff'], ['قُد بحذر… إلا في السباق', '#e9b23c', '#26201a'], ['عروس البحر', '#17808a', '#fff'], ['النهاية', '#fff', '#111'], ['الانطلاق', '#ff6b4a', '#260a03'], ['سوق الثلاثاء   ↑', '#0f6b4b', '#fff'], ['برج طرابلس', '#2b3138', '#f1dfae'], ['بركيجو برج طرابلس', '#12507a', '#fff'], ['الميناء', '#12507a', '#fff'], ['السراي الحمراء   ↑', '#0f6b4b', '#fff'], ['مطار معيتيقة الدولي', '#f4f4f0', '#15181b'], ['ميدان الشهداء', '#7a3f22', '#fff'], ['ميناء طرابلس', '#f4f4f0', '#15181b']], NS = 16;
const signCanvas = document.createElement('canvas'); signCanvas.width = 1024; signCanvas.height = 2048; const texSign = new THREE.CanvasTexture(signCanvas); texSign.encoding = THREE.sRGBEncoding;
function drawSigns() { const g = signCanvas.getContext('2d'); SIGNS.forEach(([t, bg, fg], i) => { const y = i * 128; g.fillStyle = bg; g.fillRect(0, y, 1024, 128);
  if (i === 6) for (let a = 0; a < 32; a++) for (let b = 0; b < 4; b++) if ((a + b) % 2 && (a < 9 || a > 22)) { g.fillStyle = '#111'; g.fillRect(a * 32, y + b * 32, 32, 32); }
  g.strokeStyle = '#fff8'; g.lineWidth = 4; g.strokeRect(8, y + 8, 1008, 112); g.fillStyle = fg; g.font = '84px Lalezar, Tajawal, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.fillText(t, 512, y + 70, 960); }); texSign.needsUpdate = true; }
drawSigns(); if (document.fonts) document.fonts.load('84px Lalezar', 'طرابلس').then(drawSigns).catch(() => {});
function signQuad(f, i, w, y0, y1) { const v1 = 1 - i / NS - .002, v0 = 1 - (i + 1) / NS + .002; bat('sign', f.s).quad(f(-w/2, y0, 0), f(w/2, y0, 0), f(w/2, y1, 0), f(-w/2, y1, 0), W1, 0, v0, 1, v1); }

const [wA, wAe] = windows('punch'), [wB, wBe] = windows('flat'), [wG, wGe] = windows('glass'), [wS, wSe] = windows('tiny');
const L = (o) => new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
const add = o => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, ...o });
const MAT = {
  road: L({ map: texRoad }), kerb: L({ map: texKerb }), grass: L({ map: texGrass }), sand: L({ map: texSand }), pave: L({ map: texPave }), plain: L({}), leaf: L({ side: THREE.DoubleSide }),
  bA: L({ map: wA, emissiveMap: wAe, emissive: 0xffffff }), bB: L({ map: wB, emissiveMap: wBe, emissive: 0xffffff }), bG: L({ map: wG, emissiveMap: wGe, emissive: 0xffffff }),
  bush: L({ map: cv(256, 256, (g, w, h) => { g.fillStyle = '#5a7040'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { g.fillStyle = ['#8aa862', '#6f8f4b', '#3f5529', '#2f421f', '#a4be78'][rnd() * 5 | 0]; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 3 + rnd() * 4, 1.6 + rnd() * 2, rnd() * 3, 0, 7); g.fill(); } }) }),
  bS: L({ map: wS, emissiveMap: wSe, emissive: 0xffffff }), teal: L({ map: texTeal, emissiveMap: texTeal, emissive: 0x3f8f86 }), lit: new THREE.MeshBasicMaterial({ color: 0x2b3640 }),
  asph: L({ map: cv(512, 512, (c, w, h) => asphalt(c, w, h, 14)) }),
  diag: L({ map: texDiag, emissiveMap: texDiag, emissive: 0x5a4f86 }), sign: L({ map: texSign, emissiveMap: texSign, emissive: 0xffffff }),
  neon: new THREE.MeshBasicMaterial({ vertexColors: true }), pool: add({ map: glowTex }), glow: null };


// خطوط الإضاءة على الأبراج: أخضر ثم أزرق ثم بنفسجي ثم أبيض، واللون يصعد من أسفل إلى أعلى
MAT.led = new THREE.ShaderMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { get value() { return window.LEDT ?? performance.now() / 1000 % 3200; } }, n: { value: 0 } },
  vertexShader: 'varying vec3 vC; varying vec2 vU; varying float vD; void main() { vC = color; vU = uv; vec4 p = modelViewMatrix * vec4(position, 1.); vD = -p.z; gl_Position = projectionMatrix * p; }',
  fragmentShader: `uniform float t, n; varying vec3 vC; varying vec2 vU; varying float vD;
vec3 pal(float i) { i = mod(i, 4.); return i < .5 ? vec3(.04, 1., .28) : i < 1.5 ? vec3(.08, .34, 1.) : i < 2.5 ? vec3(.72, .1, 1.) : vec3(.82, .9, 1.); }
void main() { float k = floor(vC.g * 8. + .5), strip = k < .5 || k == 3. || k == 5. ? 1. : 0., y = strip > .5 ? vU.y : k == 1. ? vU.y * vC.b : 0.;
  float ph = t / 8. + vC.r * 8. - y * .3, i = floor(ph), a; vec3 c = mix(pal(i), pal(i + 1.), smoothstep(.8, 1., ph - i));
  if (k == 3.) c = vec3(1., .1, .06); if (k == 4.) c = vec3(.9, 1., .72); if (k == 5.) c = vec3(1., .78, .2);
  if (strip > .5) { float u = abs(vU.x), q = smoothstep(.36, .16, u); if (k < .5) c *= .84 + .16 * sin(y * 42. - t * 2.2); c = c * (q * 1.25 + exp(-u * u * 6.) * .6 * (1. - u)) + q * .3; if (k == 5.) c *= .5; }
  else if (k == 1.) c *= .42 * pow(1. - vU.y, .6); else { float r = dot(vU, vU); c *= max(0., 1. - r) * exp(-r * 2.2) * (k == 4. ? .5 : .6); }
  gl_FragColor = vec4(c * n * exp(-vD * .00025), 1.); }` }); MAT.led.visible = false;
// نوع الخط: 0 متغير اللون، 1 غسل جدار، 2 ضوء على الأرض، 3 أحمر، 4 كشاف، 5 أصفر. و o ترتيب البرج في الألوان
const ledStrip = (f, a, b, n, w = .5, o = 0, k = 0) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], c = [d[1] * n[2] - d[2] * n[1], d[2] * n[0] - d[0] * n[2], d[0] * n[1] - d[1] * n[0]], l = Math.hypot(...c) || 1, e = k === 5 ? 0 : .28, p = (q, s) => f(...[0, 1, 2].map(i => q[i] + c[i] / l * s * w * (k === 5 ? 1.5 : 4.4) + n[i] * e)); bat('led', f.s).quad(p(a, -1), p(a, 1), p(b, 1), p(b, -1), [o / 8, k / 8, 0], -1, a[1] / 128, 1, b[1] / 128); };
const ledBox = (f, x0, x1, y0, y1, z, o, w) => { for (const x of [x0, x1]) ledStrip(f, [x, y0, z], [x, y1, z], [0, 0, 1], w, o); ledStrip(f, [x0, y1, z], [x1, y1, z], [0, 0, 1], w, o); };
const ledWash = (f, x0, x1, y0, y1, z, o) => bat('led', f.s).quad(f(x0, y0, z + .22), f(x1, y0, z + .22), f(x1, y1, z + .22), f(x0, y1, z + .22), [o / 8, 1 / 8, y1 / 128], 0, 0, 1, 1);
const ledPool = (x, z, r, o, k = 2, y = .24, s = 0) => bat('led', s).quad([x - r, y, z + r], [x + r, y, z + r], [x + r, y, z - r], [x - r, y, z - r], [o / 8, k / 8, 0], -1, -1, 1, 1);
const ledRing = (f, n, r, y, x, z, o, w, k) => { const q = ngon(n, r, x, z); q.forEach((a, i) => { const b = q[(i + 1) % n], m = [(a[0] + b[0]) / 2 - x, (a[1] + b[1]) / 2 - z], l = Math.hypot(...m); ledStrip(f, [a[0], y, a[1]], [b[0], y, b[1]], [m[0] / l, 0, m[1] / l], w, o, k); }); };

/* ---------- الأرض والطريق ---------- */
const A = S0, Z = S1 - 20;
ribbon('road', A, Z, 1.5, 14, W1, { U: 1, T: 12 });
for (let s = A; s < Z; s += 10) bat('road', s).quad(P(s + 10, -1.5), P(s + 10, -14), P(s, -14), P(s, -1.5), W1, 0, s/12, 1, (s + 10)/12);
for (const [d, f] of [[14, -1], [-14, 1], [1.5, 1], [-1.5, -1]]) wall('kerb', A, Z, d, 0, .28, W1, f === 1 ? 1 : -1);
ribbon('kerb', A, Z, 14, 14.4, W1, { up: .28, T: 4, U: .2 }); ribbon('kerb', A, Z, -14.4, -14, W1, { up: .28, T: 4, U: .2 });
ribbon('pave', A, Z, 14.4, 19, W1, { up: .28, T: 4 }); ribbon('pave', A, Z, -19, -14.4, W1, { up: .28, T: 4 });
ribbon('pave', A, Z, -1.5, 1.5, W1, { up: .28, T: 4 });
ribbon('grass', A, Z, 19, 27, W1); ribbon('grass', A, Z, 27, 36, W1);
ribbon('sand', A, Z, 36, 56, W1); ribbon('sand', A, Z, 56, 82, W1); ribbon('sand', 4440, 5990, 82, 150, W1); ribbon('sand', 4440, 5990, 150, 202, W1);
ribbon('grass', A, Z, -27, -19, W1); ribbon('grass', A, Z, -35, -27, W1);
ribbon('sand', A, Z, -400, -35, hex('#cfc3b3'), { step: 20, T: 30 });
for (let s = A; s < Z; s += 26) if ((s / 200 | 0) % 2) ribbon('grass', s, Math.min(Z, s + 20), -1.1, 1.1, hex('#dfffd0'), { up: .36 });
// حاجز جهة البحر
const steel = hex('#c9ced0');
wall('plain', A, Z, 18.6, .75, .95, steel, -1); wall('plain', A, Z, 18.6, 1.15, 1.4, steel, -1);
for (let s = A; s < Z; s += 6) prism(bat('plain', s), frame(s, 18.7), rect(.12, .12), 0, 1.45, steel, { open: 1 });

/* ---------- أدوات المشهد ---------- */
const lamps = []; // للتوهج الليلي
function lamp(s) { const f = frame(s, 0), b = bat('plain', s), c = hex('#8d9698'); prism(b, f, ngon(5, .13), .2, 9, c, { top: .6, open: 1 });
  for (const m of [-1, 1]) { b.quad(f(0, 8.2, 0), f(m * 3.4, 10, 0), f(m * 3.4, 10.15, 0), f(0, 8.5, 0), c); b.quad(f(0, 8.5, 0), f(m * 3.4, 10.15, 0), f(m * 3.4, 10, 0), f(0, 8.2, 0), c);
    prism(b, f, rect(1.1, .4, m * 3.7), 9.95, 10.15, c); prism(bat('neon', s), f, rect(.8, .3, m * 3.7), 9.88, 9.95, hex('#fff1cf'));
    const zone = s > 3900 && s < 4900 ? (m > 0 ? '#ff4f9a' : '#5fd0ff') : s > 2900 && s < 3700 ? '#7dffb0' : '#ffd9a0'; lamps.push([f(m * 3.7, 9.9, 0), hex(zone), s, m]); } }
function pool(s, d, r, col, k) { const c = col.map(v => v * k); bat('pool', s).quad(P(s - r * 1.3, d - r, .06), P(s - r * 1.3, d + r, .06), P(s + r * 1.3, d + r, .06), P(s + r * 1.3, d - r, .06), c, 0, 0, 1, 1); }
function palm(s, d, h = 5 + rnd() * 3) { const f = frame(s, d, rnd() * 6), t = bat('plain', s), l = bat('leaf', s), lean = (rnd() - .5) * .9;
  prism(t, f, ngon(6, .3), 0, h, hex('#7a5c40'), { top: .62, ox: lean, open: 1 }); prism(t, f, ngon(6, .42, lean), h - .5, h + .15, hex('#93683c'), { top: .6 });
  const n = 10; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rnd() * .3, r = 2.5 + rnd() * .6, ca = Math.cos(a), sa = Math.sin(a), g = hex(['#3f7a35', '#4c8b3d', '#356a30'][i % 3]), up = i % 2 ? .9 : .2;
    const pt = (q, w) => { const x = r * q, y = h + up * Math.sin(q * 2.2) - q * q * 1.7; return f(lean + ca * x - sa * w, y - Math.abs(w) * .35, sa * x + ca * w); };
    [[0, .35], [.35, .7], [.7, 1]].forEach(([q, e]) => { const w = q ? .42 : .15, w2 = e === 1 ? .04 : .42; l.quad(pt(q, 0), pt(q, w), pt(e, w2), pt(e, 0), g); l.quad(pt(q, -w), pt(q, 0), pt(e, 0), pt(e, -w2), g); }); } }
function billboard(s, d, i, yaw = 0) { const f = frame(s, d, yaw), b = bat('plain', s), c = hex('#4a4f52'); for (const x of [-3, 3]) prism(b, f, ngon(6, .2, x, -.3), 0, 5, c, { open: 1 }); prism(b, f, rect(11.4, .5, 0, -.35), 4.4, 8.2, c); signQuad(f, i, 11, 4.6, 8); }
function gantry(s, i, col = '#6a7276') { const f = frame(s, 0), b = bat('plain', s), c = hex(col); for (const x of [.0, 16.4]) prism(b, f, rect(.4, .4, x), 0, 8.6, c); prism(b, f, rect(16.4, .35, 8.2, -.3), 7.9, 8.5, c); const g = frame(s, 7.8); signQuad(g, i, 11.5, 5.9, 7.9); }
const PALE = ['#efe4d2', '#e6d6bd', '#f4eee4', '#dcc9b0', '#e9dccb', '#d9c0a4', '#f0dcc4'].map(hex);
function block(s, d, w, dp, h, yaw = 0, m) { const f = frame(s, d, yaw, 0), c = PALE[rnd() * PALE.length | 0]; m = m || ['bA', 'bB', 'bB', 'bG'][rnd() * 4 | 0]; const T = m === 'bG' ? 26 : 28; prism(bat(m, s), f, rect(w, dp), 0, h, c, { T, roof: hex('#b9ab98') });
  const b = bat('plain', s); prism(b, f, rect(w + .5, dp + .5), h, h + .7, c); if (rnd() < .6) prism(b, f, rect(w * .3, dp * .3, w * .2 * (rnd() - .5), 0), h, h + 3, c); if (rnd() < .5) prism(b, f, ngon(8, 1, -w * .25, dp * .2), h + .6, h + 2.4, hex('#d9e2e4')); }

/* ---------- أدوات المعالم ---------- */
const keep = []; // نطاقات محجوزة جهة المدينة
const reserve = (a, b) => keep.push([a, b]), free = (s, m = 0) => !keep.some(([a, b]) => s > a - m && s < b + m);
const CREAM = hex('#efe5d3'), DK = hex('#262f38');
// واجهة بفتحات: contour عكس عقارب الساعة، والفتحات بأي اتجاه
function panel(b, f, contour, holes, z0, z1, col) { const area = p => p.reduce((a, q, i) => { const r = p[(i + 1) % p.length]; return a + q[0]*r[1] - r[0]*q[1]; }, 0); const c = area(contour) < 0 ? [...contour].reverse() : contour, hs = holes.map(h => area(h) > 0 ? [...h].reverse() : h), v = p => p.map(q => new THREE.Vector2(...q)), all = [...c, ...hs.flat()];
  for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(v(c), hs.map(v))) { const [p, q, r] = [all[i], all[j], all[k]]; b.tri(f(p[0], p[1], z1), f(q[0], q[1], z1), f(r[0], r[1], z1), col); b.tri(f(q[0], q[1], z0), f(p[0], p[1], z0), f(r[0], r[1], z0), col); }
  for (const p of [c, ...hs]) p.forEach((a, i) => { const e = p[(i + 1) % p.length]; b.quad(f(a[0], a[1], z1), f(a[0], a[1], z0), f(e[0], e[1], z0), f(e[0], e[1], z1), col); }); }
const box2 = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const arch = (x, w, y0, y1, k = 1.5) => { const r = [], h = w * k; r.push([x - w, y0], [x + w, y0], [x + w, y1 - h]); for (let i = 1; i < 5; i++) { const t = i / 5; r.push([x + w * (1 - t * t * .55 - t * .45), y1 - h + h * Math.sin(t * 1.35) / Math.sin(1.35)]); } r.push([x, y1]); for (let i = 4; i > 0; i--) { const t = i / 5; r.push([x - w * (1 - t * t * .55 - t * .45), y1 - h + h * Math.sin(t * 1.35) / Math.sin(1.35)]); } r.push([x - w, y1 - h]); return r; };
const face = (m, f, pts, z, col) => { for (let i = 1; i < pts.length - 1; i++) bat(m, f.s).tri(f(pts[0][0], pts[0][1], z), f(pts[i][0], pts[i][1], z), f(pts[i+1][0], pts[i+1][1], z), col); };
const win = (f, x0, x1, y0, y1, z, p = .4) => face(rnd() < p ? 'lit' : 'plain', f, box2(x0, x1, y0, y1), z, DK);
const turn = f => { const g = (x, y, z) => f(-x, y, -z); g.s = f.s; return g; }, side = (f, k) => { const g = (x, y, z) => f(z * k, y, -x * k); g.s = f.s; return g; };

/* ---------- المعالم (من صور صاحب اللعبة) ---------- */
// واجهات الأبراج الأمامية نحو البحر والبركيجو
function tripoliTower(s, d, yaw) { const f = frame(s, d, yaw, 0), b = bat('plain', s), c = CREAM, stone = hex('#e4d8c3');
  for (const k of [-1, 1]) { prism(b, f, rect(15, 30, k * 17.5), 0, 100, c); prism(b, f, rect(2.4, 24, k * 26), 0, 94, stone); prism(b, f, rect(3, 27, k * 8.5), 0, 93, c); prism(b, f, rect(2.6, 23, k * 5.8), 0, 85, c); }
  panel(b, f, box2(-4.7, 4.7, 20, 98), [arch(0, 3.8, 20.2, 72, 1.3)], -9, 9, hex('#3f7484'));
  for (const g of [f, turn(f)]) { face('plain', g, box2(-4.6, 4.6, 78, 98), 9.05, hex('#6b8748')); const disc = (r, y, z, col, n = 20, m = 'plain') => face(m, g, Array.from({ length: n }, (_, i) => [Math.cos(i/n*6.2832) * r, y + Math.sin(i/n*6.2832) * r]), z, col);
    disc(2.9, 91, 9.15, c); disc(2.4, 91, 9.2, DK, 20, 'lit'); for (const a of [0, .7854]) { const q = (r, z, col) => face('plain', g, [0, 1, 2, 3].map(i => [Math.cos(a + i*1.5708) * r, 82 + Math.sin(a + i*1.5708) * r]), z, col); q(2.8, 9.15, c); q(2.1, 9.2, hex('#5c7a46')); }
    for (const k of [-1, 1]) { const x = k * 17.5; for (let y = 23; y < 88; y += 3.7) win(g, x - 1.9, x + 1.9, y, y + 2.5, 15.06); face('plain', g, arch(x, 1.9, 89, 95.5, 1.2), 15.06, DK); for (const e of [-4, 4]) face('plain', g, box2(x + e - .22, x + e + .22, 24, 91), 15.05, DK); for (let i = -2; i <= 2; i++) face('plain', g, box2(x + i * 1.7 - .22, x + i * 1.7 + .22, 96.4, 98.8), 15.05, DK); face('plain', g, box2(k * 9.3 - .75, k * 9.3 + .75, 21, 90), 13.58, DK); face('plain', g, box2(k * 6.2 - .6, k * 6.2 + .6, 21, 82), 11.58, DK); } }
  for (const k of [-1, 1]) { const g = side(f, k); for (const x of [-9, -4.5, 0, 4.5, 9]) face('plain', g, box2(x - .4, x + .4, 22, 92), 27.25, DK); }
  prism(b, f, ngon(28, 12.6), 100, 101.8, c); prism(bat('lit', s), f, ngon(28, 12.2), 101.8, 104.8, DK, { open: 1 }); prism(b, f, ngon(28, 12.8), 104.8, 106.6, c); prism(b, f, ngon(28, 12), 106.6, 108, stone, { top: .7 });
  for (const k of [-1, 1]) prism(b, f, rect(31, 38, k * 22), 0, 20, c); prism(b, f, rect(14, 34), 0, 16, stone);
  for (const g of [f, turn(f)]) { for (const x of [-27, -18, 18, 27]) { face('lit', g, arch(x, 2.1, 11.5, 16.5, 1.1), 19.06, DK); face('plain', g, box2(x - .5, x + .5, 7.5, 10.5), 19.06, DK); } for (const k of [-1, 1]) face('plain', g, box2(k * 22 - 13, k * 22 + 13, .1, 5.5), 19.05, hex('#4a3c34')); panel(b, g, arch(0, 6.6, 0, 19.5, .95), [arch(0, 4.7, .05, 17.2, .95)], 17, 20, c); face('lit', g, arch(0, 4.7, .05, 17.2, .95), 17.6, hex('#2f5a5c')); }
  for (const g of [f, turn(f)]) for (const k of [-1, 1]) { ledBox(g, k * 10.2, k * 24.8, 21, 99.4, 15, 2); ledStrip(g, [k * 7.2, 21, 13.5], [k * 7.2, 92, 13.5], [0, 0, 1], .5, 2); ledWash(g, k > 0 ? 10 : -25, k > 0 ? 25 : -10, 20, 100, 15, 2); }
  for (const k of [-1, 1]) { const g = side(f, k); ledBox(g, -11.5, 11.5, 21, 93.5, 27.2, 2); ledWash(g, -12, 12, 20, 94, 27.2, 2); } ledRing(f, 24, 12.8, 105.6, 0, 0, 2, .6); { const p = f(0, 0, 0); ledPool(p[0], p[2], 52, 2, 2, .24, s); }
  const v = i => 1 - i / NS, q = (x, y, z) => f(x, y, z); bat('sign', s).quad(q(-4.6, 4.6, 20.1), q(4.6, 4.6, 20.1), q(4.6, 6, 20.1), q(-4.6, 6, 20.1), W1, 0, v(10), 1, v(9)); }
function abuLayla(s, d, yaw) { const f = frame(s, d, yaw, 0), b = bat('plain', s), w = bat('bS', s), c = hex('#f0dfcd'), tan = hex('#d6b486'), o = { T: 28 };
  prism(w, f, rect(23, 30, -16.5), 22, 112, c, o); prism(b, f, rect(23.1, 30.1, -16.5), 107.5, 113, c); prism(w, f, rect(22, 28, 17), 20, 88, c, o); prism(b, f, rect(22.1, 28.1, 17), 84.5, 89, c);
  prism(bat('bG', s), f, ngon(16, 9.5, -1, -8), 0, 111, hex('#4f8fdc'), { T: 26, roof: hex('#c8ccd0') }); prism(b, f, ngon(24, 10.5, -3, -6), 114, 114.8, hex('#d9dcde')); prism(b, f, ngon(8, 2, -3, -6), 111, 114, hex('#9aa0a4'));
  panel(b, f, box2(-5, 6, 18, 66), [arch(.5, 4, 18.1, 50, 1.4), box2(-3.4, 4.4, 60, 64)], 6, 11, c); for (const g of [f]) { for (let i = 0; i < 3; i++) for (const y of [52.5, 56]) win(g, -3.2 + i * 2.7, -1.2 + i * 2.7, y, y + 2.2, 11.05);
    face('plain', g, [[-23.5, 88], [-23.5, 55], [-20.5, 55], [-20.5, 58], [-17.5, 58], [-17.5, 61], [-13, 61], [-13, 88]].reverse(), 15.3, DK); for (let y = 60; y < 88; y += 4) face('plain', g, box2(-23.4, -13.1, y, y + .3), 15.4, hex('#59636b')); for (const x of [-25, -18.5, -12]) { win(g, x - 2.2, x + 2.2, 32, 47, 15.3, .3); for (const y of [36, 41]) face('plain', g, box2(x - 2.2, x + 2.2, y, y + .4), 15.4, hex('#59636b')); }
    win(g, 21, 24.6, 42, 64, 14.3, .3); win(g, 21, 24.6, 24, 37, 14.3, .3); for (const y of [40, 47, 76]) { win(g, 9, 14.5, y, y + (y > 70 ? 8 : 4.5), 14.3, .2); for (const x of [9, 11.7, 14.4]) prism(b, g, rect(.6, .6, x, 14.7), y, y + (y > 70 ? 8 : 4.5), c); } }
  for (const g of [f, turn(f)]) { for (const [x0, x1] of [[-27.5, -5.5], [6.5, 27.5]]) for (let i = 0; i < 6; i++) { const k = g === f ? 1 : -1, z = g === f ? (x0 < 0 ? 15.12 : 14.12) : (x0 < 0 ? 15.12 : 14.12), x = lerp(x0, x1, (i + .5) / 6) * k, top = x0 < 0 ? 107.9 : 84.9; for (const y of [0, 2.6]) win(g, x - 1.2, x + 1.2, top + y - (y ? 0 : .3), top + y + 1.7, z); } }
  for (const [g, m] of [[f, 1], [turn(f), -1]]) { for (const x of [-28, -5.2]) ledStrip(g, [x * m, 27, 15], [x * m, 106, 15], [0, 0, 1], .5, 3); for (const x of [6.2, 27.8]) ledStrip(g, [x * m, 23, 14], [x * m, 86.5, 14], [0, 0, 1], .5, 3); for (const x of [-23, -20.5, -18, -15.5, -13.2]) ledStrip(g, [x * m, m > 0 && x < -17 ? 60 : 56, 15.2], [x * m, 88, 15.2], [0, 0, 1], .32, 3); ledStrip(g, [-28 * m, 106.6, 15], [-5 * m, 106.6, 15], [0, 0, 1], .45, 3); ledStrip(g, [6 * m, 87, 14], [28 * m, 87, 14], [0, 0, 1], .45, 3); for (const y of [109.4, 111]) ledStrip(g, [-28 * m, y, 15], [-5 * m, y, 15], [0, 0, 1], .5, 3, 3); }
  for (const [g, x0, h, z] of [[side(f, -1), 0, 106, 28], [side(f, 1), 0, 86.5, 28]]) { for (const x of [-13.6, 13.6]) ledStrip(g, [x, 27, z], [x, h, z], [0, 0, 1], .5, 3); ledWash(g, -14, 14, 25, h, z, 3); } ledRing(f, 24, 10.6, 114.4, -3, -6, 3, .5); { const p = f(0, 0, 0); ledPool(p[0], p[2], 54, 3, 2, .24, s); }
  for (const [x, W, h] of [[-18, 27, 26], [18.5, 25, 22]]) prism(b, f, rect(W, 36, x), 0, h, tan); prism(b, f, rect(13, 35, .5), 0, 23, hex('#8a745c')); face('lit', f, box2(-2, 3, 0, 12), 17.6, DK); for (const [x0, n] of [[-29, 5], [8, 5]]) for (let i = 0; i < n; i++) for (const y of [7, 11, 15, 19]) win(f, x0 + i * 5 + .6, x0 + i * 5 + 2.6, y, y + 2.1, 18.06); for (const x of [-26, -19, -12, 11, 18, 25]) face('lit', f, box2(x - 1.7, x + 1.7, 0, 4.4), 18.06, DK); }
function glassTower(s, d, yaw) { const f = frame(s, d, yaw, 0), p = rect(24, 24), H = [110, 101, 97, 101], g = bat('teal', s), b = bat('diag', s);
  p.forEach(([x, z], i) => { const j = (i + 1) % 4, [x2, z2] = p[j]; (i < 2 ? g : b).quad(f(x, 8, z), f(x2, 8, z2), f(x2, H[j], z2), f(x, H[i], z), W1, 0, 0, 1, 1); { const l = Math.hypot(x2 - x, z2 - z), n = [-(z2 - z) / l, 0, (x2 - x) / l], sg = n[0] * (x + x2) + n[2] * (z + z2) < 0 ? -1 : 1, e = i % 2; for (const [a, y0, c, y1] of [[0, .16, 1, .1], [0, .9, 1, .98], [.38, .98, 1, .84], [0, .82, .8, .96], [0, .6, 1, .7], [0, .68, 1, .56], [0, .44, 1, .5]]) { const u = e ? 1 - a : a, v = e ? 1 - c : c; ledStrip(f, [lerp(x, x2, u), y0 * 97, lerp(z, z2, u)], [lerp(x, x2, v), y1 * 97, lerp(z, z2, v)], [n[0] * sg, 0, n[2] * sg], .7, 0); } } }); const q = i => f(p[i][0], H[i], p[i][1]); bat('plain', s).quad(q(0), q(1), q(2), q(3), hex('#7f8a8c'));
  const r = bat('plain', s), c = hex('#8f9698'); prism(g, f, rect(40, 34, -4, 2), 0, 9, W1, { T: 20 }); const T = [[-28, 22, 8], [20, 22, 15], [20, -20, 15], [-28, -20, 8]].map(([x, z, y]) => f(x, y, z)), U = [[-28, 22, 7], [20, 22, 14], [20, -20, 14], [-28, -20, 7]].map(([x, z, y]) => f(x, y, z)); r.quad(...T, c); r.quad(U[3], U[2], U[1], U[0], hex('#6d7476')); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; r.quad(U[i], U[j], T[j], T[i], c); } for (const z of [-16, 0, 16]) prism(r, f, rect(.8, .8, 18, z), 0, 14, c); }
function emad(s, d, yaw = .39) { const f = frame(s, d, yaw, 0), lp = f(0, 0, 0), l0 = ledPool(lp[0], lp[2], 30, 0, 2, 8, s), c = hex('#eadcc0'), k = hex('#54473a'), b = bat('plain', s), l = bat('lit', s), N = 15, fh = 3.3, y0 = 9; prism(b, f, ngon(8, 4.4), 0, 5, c, { open: 1 }); prism(b, f, ngon(8, 4.4), 5, y0, c, { top: 2.15, open: 1 });
  for (let i = 0; i < N; i++) { const y = y0 + i * fh; prism(b, f, ngon(8, 9.6), y, y + 1.6, c); prism(i % 3 ? b : l, f, ngon(8, 8.9), y + 1.6, y + fh, k, { open: 1 }); ledRing(f, 8, 9.6, y + .8, 0, 0, 0, .3); } const t = y0 + N * fh; prism(b, f, ngon(8, 9.6), t, t + 5.6, c); prism(b, f, ngon(8, 8.8), t + 1.2, t + 4.4, hex('#d3c19c')); }
function gridHotel(s, d, yaw, w, h, dp = 16) { const f = frame(s, d, yaw, 0), c = hex('#e6e0d4'), b = bat('plain', s); prism(bat('bA', s), f, rect(w, dp), 0, h, c, { T: 26 }); for (let y = 4; y < h; y += 3.25) prism(b, f, rect(w + 1.6, dp + 1.6), y, y + .55, c); prism(b, f, rect(w * .3, dp * .8), h, h + 5, hex('#c9c3b6')); prism(b, f, rect(w + 14, dp + 12), 0, 5, c); }
function curvedHotel(s, d, yaw) { const f = frame(s, d, yaw, 0), tan = hex('#e8d3ae'), n = 12, H = 72, R = 46; const b = bat('plain', s), g = bat('bG', s);
  const F = i => { const a = (i / n - .5) * 1.15; return [Math.sin(a) * R, (1 - Math.cos(a)) * R * .9]; }, K = i => { const [x] = F(i); return [x * .97, -16]; }, top = i => H + Math.pow(Math.abs(i / n - .5) * 2, 2) * 7;
  for (let i = 0; i < n; i++) { const [x, z] = F(i), [x2, z2] = F(i + 1), [q, w] = K(i), [q2, w2] = K(i + 1), glass = i > 2 && i < 9, t = top(i), t2 = top(i + 1);
    (glass ? g : bat('bA', s)).quad(f(x, 0, z), f(x2, 0, z2), f(x2, glass ? H - 8 : t2, z2), f(x, glass ? H - 8 : t, z), glass ? hex('#cfeaf5') : tan, i * .25, 0, (i + 1) * .25, 2.6);
    if (glass) b.quad(f(x, H - 8, z), f(x2, H - 8, z2), f(x2, t2, z2), f(x, t, z), tan);
    bat('bA', s).quad(f(q2, 0, w2), f(q, 0, w), f(q, t, w), f(q2, t2, w2), tan, i * .25, 0, (i + 1) * .25, 2.6); b.quad(f(x, t, z), f(x2, t2, z2), f(q2, t2, w2), f(q, t, w), tan); }
  { const fs = (a, b, ya, yb) => { const m = Math.max(1, Math.ceil(Math.abs(b - a))); for (let j = 0; j < m; j++) { const t0 = lerp(a, b, j / m), t1 = lerp(a, b, (j + 1) / m), [x, z] = F(t0), [x2, z2] = F(t1), an = ((t0 + t1) / 2 / n - .5) * 1.15; ledStrip(f, [x, lerp(ya, yb, j / m), z], [x2, lerp(ya, yb, (j + 1) / m), z2], [-Math.sin(an) * .9, 0, Math.cos(an)], .5, 1); } }; for (const [e, y] of [[.2, 71], [1.4, 67], [2.8, 62]]) { fs(e, e, 9, y); fs(n - e, n - e, 9, y); fs(e, n - e, y, y); } for (const [a, b] of [[3.4, 6], [8.6, 6]]) { fs(a, a, 9, 38); fs(a, (a + b) / 2, 38, 50); fs((a + b) / 2, b, 50, 57); } }
  for (const i of [0, n]) { const [x, z] = F(i), [q, w] = K(i), t = top(i); i ? b.quad(f(x, 0, z), f(q, 0, w), f(q, t, w), f(x, t, z), tan) : b.quad(f(q, 0, w), f(x, 0, z), f(x, t, z), f(q, t, w), tan); }
  prism(bat('bA', s), f, rect(74, 14, 0, 22), 0, 9, tan, { T: 28 }); }
function mosque(s, d) { reserve(s - 26, s + 26); const f = frame(s, d, 0, 0), c = hex('#f6f1e6'), b = bat('plain', s), g = hex('#3f8f78'); prism(b, f, rect(26, 26), 0, 9, c); prism(b, f, ngon(12, 7.5), 9, 11.5, c); let r = 7.3, y = 11.5; for (const [k, h] of [[.93, 2], [.8, 2], [.55, 1.7], [.05, 1.4]]) { prism(b, f, ngon(12, r), y, y + h, g, { top: k * 7.3 / r }); r = k * 7.3; y += h; }
  prism(b, f, rect(5, 5, 11, 12), 0, 26, c); for (const y of [12, 17, 22]) prism(b, f, rect(1.2, 5.1, 11, 12), y, y + 2.4, DK); prism(b, f, rect(5.8, 5.8, 11, 12), 26, 27, c); prism(b, f, rect(3, 3, 11, 12), 27, 31, c); }
function redCastle(s, d) { reserve(s - 95, s + 80); const f = frame(s, d, 0, 0), c = hex('#c47a55'), c2 = hex('#b56b49'), b = bat('plain', s);
  const tw = (x, z, w, dp, h, k = .9, col = c) => { const g = (a, y, e) => f(a + x, y, e + z); prism(b, g, rect(w, dp), 0, h, col, { top: k }); const W = w * k, D = dp * k; for (let i = -W/2 + .9; i < W/2; i += 2.6) for (const e of [-D/2 + .5, D/2 - .5]) prism(b, g, rect(1.3, .9, i, e), h, h + 1.4, col); for (let i = -D/2 + .9; i < D/2; i += 2.6) for (const e of [-W/2 + .5, W/2 - .5]) prism(b, g, rect(.9, 1.3, e, i), h, h + 1.4, col); };
  tw(0, 0, 40, 120, 14); tw(8, 48, 30, 32, 21, .88, c2); tw(6, -44, 28, 34, 19, .88); tw(-6, 4, 26, 40, 24, .92, c2); tw(16, 10, 12, 14, 17);
  for (let z = -46; z < 60; z += 9) prism(bat('neon', s), f, rect(.5, 1.1, 19.2, z), 7, 9, hex('#ffcf7a')); }
function mast(s, d) { const f = frame(s, d, .4, 0), b = bat('plain', s); for (let i = 0; i < 9; i++) { const w = 5 * (1 - i / 10); for (const [x, z] of rect(w, w)) prism(b, f, rect(.4, .4, x, z), i * 6, i * 6 + 6.4, hex(i % 2 ? '#f3f0ea' : '#c8402f'), { open: 1 }); prism(b, f, rect(w + .3, w + .3), i * 6, i * 6 + .4, hex('#b9b4ac')); } }
function flag(s, d) { const f = frame(s, d, 0, 0), b = bat('plain', s), cloth = (g, k) => { const X = i => i / 8 * 13, Zz = i => Math.sin(i * 1.1) * .9; for (let i = 0; i < 8; i++) for (const [y0, y1, c] of [[34, 36.2, '#1f8a4c'], [36.2, 40.6, '#16181a'], [40.6, 42.8, '#d5272f']]) { const q = [g(X(i), y0, Zz(i)), g(X(i+1), y0, Zz(i+1)), g(X(i+1), y1, Zz(i+1)), g(X(i), y1, Zz(i))]; bat('plain', s).quad(...(k ? q : q.reverse()), hex(c)); } }; prism(b, f, ngon(8, .4), 0, 43.5, hex('#e8e8e8'), { top: .5 }); cloth(f, 1); cloth(f, 0);
  for (const z of [1, -1]) { const g = z > 0 ? f : turn(f), sx = z > 0 ? 6.5 : -6.5, z1 = 1.3, dc = (x, r, c) => face('plain', g, Array.from({ length: 14 }, (_, i) => [x + Math.cos(i/14*6.283) * r, 38.4 + Math.sin(i/14*6.283) * r]), z1 + (c === W1 ? 0 : .05), c); dc(sx, 1.5, W1); dc(sx + .45, 1.2, hex('#16181a')); dc(sx + 1.2, .5, W1); } }
function shell(s, d) { reserve(s - 22, s + 22); const f = frame(s, d, 0, 0), b = bat('plain', s), c = hex('#9b8a78'), k = hex('#54483e'); for (let i = 0; i < 9; i++) { const y = i * 3.8; prism(b, f, rect(22, 34), y + 3.2, y + 3.8, c); prism(b, f, rect(13, 24), y, y + 3.2, k, { open: 1 }); for (const x of [-10, 0, 10]) for (const z of [-16, -5, 5, 16]) prism(b, f, rect(.8, .8, x, z), y, y + 3.2, c, { open: 1 }); } }
function arcade(s, d) { reserve(s - 48, s + 44); const f = frame(s, d, 0, 0), g = side(f, 1), b = bat('plain', s), c = hex('#f4efe6'); prism(b, f, rect(20, 84), 0, 15, c); prism(b, f, rect(16, 14, 0, -30), 0, 27, c); for (let x = -39; x < 40; x += 5.2) { face('lit', g, arch(x, 1.5, 8.4, 13, 1.1), 10.06, DK); win(g, x - 1, x + 1, 2.5, 6, 10.06); } prism(b, f, rect(21, 85), 15, 15.8, hex('#d8cfc0')); }
function gate(f) { const b = bat('plain', f.s), c = hex('#c9c5be'), k = hex('#25282c'); panel(b, f, box2(-4.6, 4.6, 0, 9.4), [arch(0, 2.5, .02, 6.6, 1.5)], -.8, .8, c); prism(b, f, rect(10.2, 2.6), 9.4, 10.1, k); panel(b, f, arch(0, 3.1, .01, 7.6, 1.5), [arch(0, 2.5, .02, 6.6, 1.5)], -.95, .95, k); for (const e of [-1, 1]) { const g = (x, y, z) => f(x + e * 6.5, y, z); g.s = f.s; panel(b, g, box2(-1.9, 1.9, 0, 6.2), [arch(0, 1.1, .02, 4.9, 1)], -.6, .6, c); prism(b, g, rect(4, 1.5), 6.2, 6.5, k); for (const x of [-.7, 0, .7]) prism(b, g, rect(.08, .08, x), 0, 4.2, k); } }
// كرة أوراق ناعمة بسطح غير منتظم
function blob(f, x, y, z, r, col, sy = .85) { const b = bat('bush', f.s), N = 9, K = 6, q = [], o = rnd() * 9, e = f(x, y, z); for (let k = 0; k <= K; k++) for (let i = 0; i <= N; i++) { const t = k/K*Math.PI, a = i/N*6.28319, R = r * (1 + (k && k < K ? Math.sin(a*3 + o + k*2) * .09 + Math.cos(a*2 - k + o) * .06 : 0)), p = f(x + Math.sin(t)*Math.cos(a)*R, y + Math.cos(t)*R*sy, z - Math.sin(t)*Math.sin(a)*R), l = Math.hypot(p[0]-e[0], p[1]-e[1], p[2]-e[2]); q.push([p, [(p[0]-e[0])/l, (p[1]-e[1])/l, (p[2]-e[2])/l], [i/N*3*Math.max(1, r*.6), k/K*2*Math.max(1, r*.6)]]); }
  for (let k = 0; k < K; k++) for (let i = 0; i < N; i++) { const A = q[k*(N+1)+i], B = q[(k+1)*(N+1)+i], C = q[(k+1)*(N+1)+i+1], D = q[k*(N+1)+i+1]; for (const v of [A, B, C, A, C, D]) { b.p.push(...v[0]); b.n.push(...v[1]); b.u.push(...v[2]); const s = .55 + .45 * (v[1][1] * .5 + .5); b.c.push(col[0]*s, col[1]*s, col[2]*s); } } }
function tree(s, d, h = 2.6) { const f = frame(s, d, rnd() * 6), r = .95 + rnd() * .3, g = hex(['#c2d6a8', '#d0dfb2', '#b0c896'][rnd() * 3 | 0]); prism(bat('plain', s), f, ngon(6, .08), 0, h + .3, hex('#b9b1a2'), { open: 1 }); blob(f, 0, h + .75, 0, r, g); blob(f, r * .45, h + .5, r * .3, r * .62, g); blob(f, -r * .4, h + .95, -r * .3, r * .6, g); }
function highMast(s, d, h = 27) { const f = frame(s, d), b = bat('plain', s), k = hex('#3a3f44'); prism(b, f, ngon(8, .32), 0, h, hex('#7c8286'), { top: .5, open: 1 }); prism(b, f, ngon(10, 1.3), h - .3, h + .5, k, { top: 1.5 }); prism(bat('neon', s), f, ngon(10, 1.75), h - .36, h - .3, hex('#fff4d8')); bat('neon', s).quad(f(-1.2, h - .4, -1.2), f(1.2, h - .4, -1.2), f(1.2, h - .4, 1.2), f(-1.2, h - .4, 1.2), hex('#fff4d8')); prism(b, f, rect(1, 1), 0, .5, k); return f(0, h - .6, 0); }
// عمود الإنارة على شكل ريشة النخيل
function feather(s, d, k) { const f = frame(s, d), b = bat('leaf', s), w = hex('#e3e7e9'), br = hex('#7a3f30'), pt = t => [k * (Math.pow(t, 2.2) * 3.6), 9.6 * Math.sin(t * 1.4) / Math.sin(1.4)]; let a = pt(0); for (let i = 1; i <= 8; i++) { const e = pt(i / 8), r = .13 * (1 - i / 14); b.quad(f(a[0] - r, a[1], 0), f(a[0] + r, a[1], 0), f(e[0] + r, e[1], 0), f(e[0] - r, e[1], 0), w); b.quad(f(a[0], a[1], -r), f(a[0], a[1], r), f(e[0], e[1], r), f(e[0], e[1], -r), w); a = e; }
  for (let i = 0; i < 11; i++) { const t = .6 + i * .037, p = pt(t), q = pt(t + .03), L = 1.05 * Math.sin((i + 1.4) / 12.5 * 3.1); b.quad(f(p[0], p[1], 0), f(q[0], q[1], 0), f(q[0] - k * L * .35, q[1] + L, 0), f(q[0] - k * L * .55, q[1] + L * .82, 0), br); } const h = pt(.72); prism(bat('plain', s), f, rect(1.7, .3, h[0] + k * .9), h[1] - .1, h[1] + .04, hex('#30353a')); prism(bat('neon', s), f, rect(1.1, .24, h[0] + k * 1.1), h[1] - .15, h[1] - .1, hex('#fff1cf')); lamps.push([f(h[0] + k * 1.1, h[1] - .2, 0), hex('#ffe2b4'), s, d > 0 ? 1 : -1]); }
function flyover(s) { // الجسر العلوي في السندباد — الوحيد على الطريق
  reserve(s - 40, s + 60); const curve = new THREE.CatmullRomCurve3([[s + 25, -170, .2], [s + 14, -90, 4], [s + 3, -40, 8], [s, 0, 8.6], [s + 10, 24, 8.4], [s + 45, 40, 7], [s + 95, 44, 4], [s + 150, 38, .3]].map(p => new THREE.Vector3(...p))), n = 64, w = 5, c = hex('#d8cbb8'), as = hex('#55575a'), sd = hex('#b7a48c'), rail = hex('#3d6fa8');
  const pts = curve.getSpacedPoints(n), L2 = [], R2 = []; pts.forEach((p, i) => { const q = pts[Math.min(n, i + 1)], o = pts[Math.max(0, i - 1)], a = q.x - o.x, e = q.y - o.y, l = Math.hypot(a, e); L2.push([p.x + e/l*w, p.y - a/l*w, p.z]); R2.push([p.x - e/l*w, p.y + a/l*w, p.z]); });
  const g = (p, up) => PA(p[0], p[1], Math.max(.1, p[2]) + up), b = bat('plain', s); const both = (a, e, h, k, col) => { b.quad(a, e, h, k, col); b.quad(e, a, k, h, col); };
  for (let i = 0; i < n; i++) { b.quad(g(L2[i], 0), g(R2[i], 0), g(R2[i+1], 0), g(L2[i+1], 0), as); b.quad(g(R2[i], -1.1), g(L2[i], -1.1), g(L2[i+1], -1.1), g(R2[i+1], -1.1), sd); for (const S of [L2, R2]) { both(g(S[i], -1.1), g(S[i+1], -1.1), g(S[i+1], .5), g(S[i], .5), c); for (const y of [.75, 1.1]) both(g(S[i], y), g(S[i+1], y), g(S[i+1], y + .15), g(S[i], y + .15), rail); } }
  for (let i = 4; i < n; i += 5) { const p = pts[i], a = Math.abs(p.y); if (p.z > 2.2 && (a < 1.2 || a > 16)) prism(b, frame(p.x, p.y, 0, -2), rect(1.4, 3.4), 0, p.z + 1.2, rail); } prism(b, frame(s, 0, 0, 0), rect(1.6, 3), 0, 7.6, rail); }

/* ---------- ترتيب الطريق ----------
   s=0 آخر السندباد، s=6000 جهة سوق الثلاثاء. البحر عند d الموجبة والمدينة عند d السالبة.
   الذهاب إلى الشط يسير من 6000 إلى 0 فتكون المدينة على اليمين، والعودة بالعكس. */
const PN = -Math.PI / 2; // واجهة نحو البحر
mosque(110, -56); arcade(1230, -44); shell(1470, -46); mast(1550, -62); flyover(1620); mast(3140, -52); flag(2840, -48);
reserve(3515, 3605); gridHotel(3560, -62, PN, 62, 62); redCastle(3950, -58); reserve(4500, 4625); curvedHotel(4560, -76, -1.3);
for (const p of [[4700, 84], [4752, 122], [4804, 84], [4856, 122], [4908, 84]]) emad(...p); gridHotel(5075, 96, PN + Math.PI, 66, 42);
reserve(5262, 5674); mosque(5700, -58); tripoliTower(5318, -76, PN); abuLayla(5432, -80, PN); glassTower(5548, 78, 0);
reserve(2480, 2960); for (let s = 2490; s < 2950; s += 17) { const k = 1.7 + rnd() * .9, d = -27 - rnd() * 22, f = frame(s, d, rnd() * 6), b = bat('plain', s), g = hex(rnd() < .5 ? '#a4bb8a' : '#b4c898'); prism(b, f, ngon(6, .35), 0, 4, hex('#6b5442'), { open: 1 }); blob(f, 0, 4.2 + k * 1.6, 0, 2.7 * k, g); blob(f, 1.5 * k, 4 + k, k, 1.9 * k, g); blob(f, -1.4 * k, 4.4 + 1.9 * k, -k, 1.8 * k, g); }
// البركيجو كما يُرى من الطريق
ribbon('asph', 5206, 5486, 24, 112, W1, { up: .05, T: 9 });
for (let i = 0; i < 4; i++) { const d = 40 + i * 18; ribbon('kerb', 5226, 5466, d - 1.7, d + 1.7, W1, { up: .3, T: 4, U: .4 }); ribbon('plain', 5226, 5466, d - 1.35, d + 1.35, hex('#3c3e40'), { up: .34 }); for (let s = 5228; s < 5466; s += 6) ribbon('plain', s, s + .3, d - 6.5, d + 6.5, hex('#e6e4dc'), { up: .08 }); for (let s = 5234; s < 5464; s += 24) tree(s, d); }
for (const [s, d] of [[5270, 58], [5400, 58], [5335, 94]]) highMast(s, d);
gate(frame(5345, 22, PN + Math.PI)); 
function fence(s0, s1, d, col = hex('#f1efe9')) { wall('plain', s0, s1, d, 0, 1, col, 1); wall('plain', s0, s1, d, 0, 1, col, -1); for (const y of [1.15, 1.5, 1.85, 2.2]) for (const k of [1, -1]) wall('plain', s0, s1, d, y, y + .2, hex('#9aa1a5'), k); }
fence(5206, 5336, 22); fence(5356, 5486, 22); for (const k of [1, -1]) wall('plain', 4660, 5190, 21.5, 0, 1.7, hex('#f3f1ec'), k); for (const k of [1, -1]) wall('plain', 860, 1100, -21, 0, 3.2, hex('#f3f1ec'), k); for (const k of [1, -1]) wall('plain', 3330, 3500, -21, 0, 5, hex('#dcc6a4'), k);

const signAt = (s, i, side) => { const f = frame(s, 0, side < 0 ? Math.PI : 0), b = bat('plain', s), c = hex(i === 6 ? '#222222' : i === 7 ? '#ff6b4a' : '#6a7276'); for (const x of [side < 0 ? .6 : 0, 16.4]) prism(b, f, rect(.4, .4, x), 0, 8.6, c); prism(b, f, rect(16.4, .35, 8.2, -.3), 7.9, 8.5, c); const g = (x, y, z) => f(x + 7.8, y, z); g.s = s; signQuad(g, i, 11.5, 5.9, 7.9); };
// جهة العودة (نحو برج طرابلس) ثم جهة الذهاب (نحو السندباد)
for (const [s, i] of [[12, 7], [2300, 12], [4250, 2], [5130, 9], [5760, 8], [6000, 6]]) signAt(s, i, 1);
for (const [s, i] of [[5988, 7], [5640, 9], [5020, 2], [4200, 12], [2300, 3], [0, 6]]) signAt(s, i, -1);
[[700, 23, 0], [980, -24, 1], [2050, 23, 4], [3050, -24, 5], [3700, 23, 11], [4420, -24, 1]].forEach(([s, d, i]) => { for (const k of [0, Math.PI]) { billboard(s + (k ? -.8 : 0), d, i, k); } });
// لوحات الاتجاهات كما في فيديو صاحب اللعبة
for (const [s, d, k] of [[5745, -17.2, Math.PI], [4330, -17.2, Math.PI], [4900, 17.2, 0]]) { const f = frame(s, d, k), b = bat('plain', s); prism(b, f, ngon(8, .09), .28, 6, hex('#8b9296'), { open: 1 }); [15, 14, 13].forEach((i, n) => { const y = 3.5 + n * .82; prism(b, f, rect(3.5, .06, 0, -.05), y - .03, y + .75, hex('#d5d8d9')); signQuad(f, i, 3.4, y, y + .7); }); }
// أحياء المدينة
for (let s = S0 + 10; s < S1 - 40; ) { const w = 15 + rnd() * 14; if (free(s + w / 2, w / 2 + 3)) block(s + w / 2, -48 - rnd() * 6, 18 + rnd() * 6, w, 10 + rnd() * rnd() * 30, 0); s += w + (rnd() < .25 ? 16 : 3); }
for (let r = 0; r < 3; r++) for (let s = S0; s < S1 - 60; s += 34 + rnd() * 16) { const d = -115 - r * 48; block(s, d - rnd() * 14, 22, 24, 14 + rnd() * rnd() * (30 + r * 14), rnd() * .4, s > 5100 ? 'bB' : undefined); }
// النخيل والأشجار والإنارة
const bridge = s => s > 1600 && s < 1790, corn = s => s > 4480 && s < 6100, land = s => s > 4560 && s < 5800;
for (let s = S0; s < S1 - 30; s += 21) { if (rnd() < .8 && !bridge(s) && !land(s)) palm(s + rnd() * 6, 23 + rnd() * 3); if (rnd() < .5 && !bridge(s) && !(s > 850 && s < 1110)) palm(s, -24 - rnd() * 4); if (corn(s)) { tree(s + 5, 0); tree(s + 15, 0); } else if (s % 63 < 21 && !bridge(s)) palm(s + 11, 0, 4.4); if (land(s)) palm(s, 116 + rnd() * 26); }
for (let s = S0; s < S1 - 30; s += 40) if (corn(s)) { feather(s, 15.6, -1); feather(s, -15.6, 1); } else lamp(s);
for (let s = 300; s < 4400; s += 240 + rnd() * 160) if (!bridge(s)) { const f = frame(s, 31), b = bat('plain', s); prism(b, f, rect(5, 4), 0, 2.8, hex('#f7f2e8')); prism(b, f, rect(6.4, 5.6), 2.8, 3.1, hex(rnd() < .5 ? '#ff6b4a' : '#2f9f9a')); }
for (let s = 100; s < 4400; s += 26) { const d = 44 + rnd() * 14; if (rnd() < .5 && !bridge(s)) { const f = frame(s, d), c = hex(['#ff6b4a', '#ffd24d', '#2f9f9a', '#ffffff'][rnd() * 4 | 0]); prism(bat('plain', s), f, ngon(4, .06), 0, 2.4, W1, { open: 1 }); prism(bat('plain', s), f, ngon(8, 1.7), 2.1, 2.9, c, { top: .05 }); } }
// سفن ورافعات الميناء
for (const [s, d, l, c] of [[900, 420, 60, '#a8382e'], [2500, 520, 80, '#24506b'], [3600, 380, 50, '#e07b2f'], [4050, 330, 90, '#a8382e'], [4350, 300, 70, '#24506b']]) { const f = frame(s, d, .3, -1.6), b = bat('plain', s); prism(b, f, [[-6, l/2], [6, l/2], [6, -l/2 + 8], [0, -l/2 - 4], [-6, -l/2 + 8]], 0, 6, hex(c)); prism(b, f, rect(9, 9, 0, l/2 - 7), 6, 16, W1); for (let z = -l/2 + 14; z < l/2 - 16; z += 7) prism(b, f, rect(9, 6.4, 0, z), 6, 8.5 + rnd() * 5 , hex(['#d9822b', '#3c7f8c', '#b8443a', '#e2d6c0'][rnd() * 4 | 0])); }
for (const s of [4020, 4100, 4190]) { const f = frame(s, 250, 0, -2), b = bat('plain', s), c = hex('#d9552f'); for (const x of [-7, 7]) for (const z of [-5, 5]) prism(b, f, rect(1, 1, x, z), 0, 34, c); prism(b, f, rect(60, 3, -8), 34, 36, c); prism(b, f, rect(2, 2), 36, 50, c); }

/* ---------- بناء المشهد ---------- */
const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xffffff, 120, 1000);
lamps.forEach(([p, c, s, m]) => { pool(s, m * 7, 10.5, c, .42); });
const glows = [];
for (const [k, b] of chunks) { const m = k.split('|')[0], me = new THREE.Mesh(b.geo(), MAT[m]); me.matrixAutoUpdate = false; if (['road', 'asph', 'kerb', 'pave', 'grass'].includes(m)) me.receiveShadow = true; if (m === 'pool') { me.renderOrder = 2; glows.push(me); } scene.add(me); }
chunks.clear();
{ const by = {}; for (const [p, c, s] of lamps) { const k = Math.floor(s / CH), o = by[k] = by[k] || [[], []]; o[0].push(...p); o[1].push(...c); }
  const pm = new THREE.PointsMaterial({ size: 5.5, map: glowTex, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  for (const k in by) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(by[k][0], 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(by[k][1], 3)); const p = new THREE.Points(g, pm); scene.add(p); glows.push(p); } }
const sea = new THREE.Mesh(new THREE.PlaneGeometry(3600, 3600), new THREE.MeshBasicMaterial({ map: texSea })); sea.rotation.x = -Math.PI / 2; sea.position.y = -1.7; texSea.repeat.set(70, 70); scene.add(sea);
const hemi = new THREE.HemisphereLight(0xffffff, 0x8a7a68, .7), sun = new THREE.DirectionalLight(0xffffff, .7); scene.add(hemi, sun, sun.target); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 10, far: 140 }); sun.shadow.bias = -.0012; sun.shadow.normalBias = .03;
const skyC = document.createElement('canvas'); skyC.width = 1024; skyC.height = 512; const skyT = new THREE.CanvasTexture(skyC); skyT.encoding = THREE.sRGBEncoding;
const sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 20), new THREE.MeshBasicMaterial({ map: skyT, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false })); sky.renderOrder = -1; scene.add(sky);
const ENV = {
  day: { g: ['#2563b0', '#6fa5da', '#cfdfe8'], fog: '#c3d3de', cl: ['#ffffff', '#9fb0c0'], cov: .47, sun: ['#fff0d6', 2.5], dir: [46, 58, 30], hemi: ['#bcd6f2', '#6f675c', 1.05], sea: '#2f7f98', n: 0, far: 1250, exp: .92, glow: [255, 246, 225, .5] },
  cloud: { g: ['#8b97a6', '#aeb7c1', '#d0d4d7'], fog: '#c0c6cc', cl: ['#eceef0', '#8f969f'], cov: .3, sun: ['#f4f1ea', 1.25], dir: [40, 60, 24], hemi: ['#d3dae4', '#7a736b', 1.2], sea: '#6d8993', n: 0, far: 1100, exp: .95, glow: [240, 240, 238, .25] },
  rain: { g: ['#5d6771', '#7b858e', '#a3abb1'], fog: '#98a1a8', cl: ['#a9b0b6', '#5c656e'], cov: .16, sun: ['#dfe4ea', .5], dir: [40, 60, 24], hemi: ['#d3dae4', '#7a736b', 1.2], sea: '#6d8993', n: 0, far: 620, exp: .84, glow: [240, 240, 238, .25] },
  dusk: { g: ['#3d5878', '#8a8fa6', '#f3a26c'], fog: '#d59c80', cl: ['#ffb98c', '#5d6480'], cov: .45, sun: ['#ffa868', 2.1], dir: [58, 24, -34], hemi: ['#b7a9c4', '#6b5348', 1.0], sea: '#4d7f92', n: .5, far: 1100, exp: .95, glow: [255, 176, 96, .85] },
  night: { g: ['#03060d', '#0a1322', '#252b45'], fog: '#131a2b', cl: ['#2a3450', '#10172a'], cov: .5, sun: ['#8fa6e8', .3], dir: [40, 50, 20], hemi: ['#5b6da6', '#2b2838', .5], sea: '#0e2233', n: 1, far: 900, exp: 1.05, glow: [120, 140, 200, .1] } };
const NT = Float32Array.from({ length: 65536 }, () => rnd()), vn = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), a = x - X, b = y - Y, u = a*a*(3 - 2*a), v = b*b*(3 - 2*b), q = (i, j) => NT[((X + i) & 255) + (((Y + j) & 255) << 8)]; return (q(0,0)*(1-u) + q(1,0)*u)*(1-v) + (q(0,1)*(1-u) + q(1,1)*u)*v; }, fbm = (x, y) => vn(x, y)*.5 + vn(x*2.1+7, y*2.1)*.25 + vn(x*4.3, y*4.3+3)*.13 + vn(x*8.9, y*8.9)*.075 + vn(x*18, y*18)*.045;
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); let envT = null, NIGHT = 0, SUN = [46, 58, 30];
function setEnv(k) { const e = ENV[k], K = k === 'cloud' || k === 'rain' ? 'day' : k, W = 1024, H = 512, h2 = H / 2, g = skyC.getContext('2d'), im = g.createImageData(W, H), D = im.data, G = e.g.map(rgb), fg = rgb(e.fog), cl = e.cl.map(rgb), sl = Math.hypot(...e.dir), sd = e.dir.map(v => v / sl); NIGHT = e.n; SUN = e.dir;
  for (let y = 0; y < H; y++) { const el = (1 - y / h2) * Math.PI / 2, se = Math.sin(el), ce = Math.cos(el), t = y / h2; for (let x = 0; x < W; x++) { const o = (y * W + x) * 4; if (y >= h2) { D[o] = fg[0]; D[o+1] = fg[1]; D[o+2] = fg[2]; D[o+3] = 255; continue; } const a = x / W * 6.28319, dx = -Math.cos(a) * ce, dz = Math.sin(a) * ce, ds = Math.max(0, dx*sd[0] + se*sd[1] + dz*sd[2]), hz = smooth((t - .86) / .14), u = t < .62 ? t / .62 : (t - .62) / .38, A = t < .62 ? G[0] : G[1], B = t < .62 ? G[1] : G[2], c = [0, 1, 2].map(i => lerp(A[i], B[i], u)), gl = Math.pow(ds, 24) * e.glow[3] + Math.pow(ds, 900) * (e.n < 1 ? 1.6 : 0); for (let i = 0; i < 3; i++) c[i] = lerp(c[i], e.glow[i], Math.min(1, gl));
      const kk = 2.3 / (se + .13), px = dx * kk + 9, pz = dz * kk + 5, n = fbm(px, pz), cd = smooth((n - e.cov) / .17) * smooth((se - .015) / .09) * .93; if (cd > .01) { const sh = clamp(.62 + (n - fbm(px + sd[0] * .22, pz + sd[2] * .22)) * 4.2, 0, 1); for (let i = 0; i < 3; i++) c[i] = lerp(c[i], lerp(cl[1][i], cl[0][i], sh), cd); } else if (k === 'night' && rnd() < .0016) { const s = 90 + rnd() * 150; c[0] += s; c[1] += s; c[2] += s; } D[o] = lerp(c[0], fg[0], hz); D[o+1] = lerp(c[1], fg[1], hz); D[o+2] = lerp(c[2], fg[2], hz); D[o+3] = 255; } } g.putImageData(im, 0, 0); skyT.needsUpdate = true;
  scene.fog.color.set(e.fog).convertLinearToSRGB(); scene.fog.far = e.far; scene.fog.near = K === 'day' ? 160 : 110; sun.color.set(e.sun[0]); sun.intensity = e.sun[1]; hemi.color.set(e.hemi[0]); hemi.groundColor.set(e.hemi[1]); hemi.intensity = e.hemi[2]; sea.material.color.set(e.sea);
  MAT.lit.color.set({ day: '#1a242c', dusk: '#a8804f', night: '#ffd58a' }[K]); MAT.teal.emissiveIntensity = e.n * .5; for (const m of ['bA', 'bB', 'bG', 'bS']) MAT[m].emissiveIntensity = e.n * .9; MAT.sign.emissiveIntensity = e.n * .5; MAT.diag.emissiveIntensity = e.n * .35; MAT.neon.color.setScalar(.6 + e.n * .4); MAT.pool.color.setScalar(e.n * .3); MAT.led.visible = e.n > 0; MAT.led.uniforms.n.value = e.n > 0 ? .45 + .55 * e.n : 0; glows.forEach(p => { p.visible = e.n > 0; });
  if (window.RENDERER) { // انعكاس السماء والأرض على السيارات
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const q = c.getContext('2d'); q.drawImage(skyC, 0, 0, 512, 256); const gr = q.createLinearGradient(0, 126, 0, 256); gr.addColorStop(0, { day: '#8d9296', dusk: '#7c6660', night: '#171b26' }[K]); gr.addColorStop(.2, { day: '#4c4d4e', dusk: '#413a3a', night: '#0c0e14' }[K]); gr.addColorStop(1, { day: '#3a3a3b', dusk: '#2c2828', night: '#07080c' }[K]); q.fillStyle = gr; q.fillRect(0, 127, 512, 129); if (K !== 'day') { for (let i = 0; i < 26; i++) { q.fillStyle = k === 'night' ? '#ffe2b0' : '#ffd9a8'; q.fillRect(i * 20, 116 - (i % 3) * 5, 5, 4); } } else { q.fillStyle = '#a69c8e'; for (let i = 0; i < 40; i++) q.fillRect(rnd() * 512, 114 + rnd() * 6, 12, 14); }
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.mapping = THREE.EquirectangularReflectionMapping; const pm = new THREE.PMREMGenerator(RENDERER), old = envT; envT = pm.fromEquirectangular(t); scene.environment = envT.texture; pm.dispose(); t.dispose(); if (old) old.dispose(); RENDERER.toneMappingExposure = e.exp; } }
