// باركينج برج طرابلس: ساحة الدرفت والجولة الحرة.
// إحداثيات محلية: x يمين، z للخلف. الساحة بعيدة عن الطريق حتى لا يظهر أحدهما في الآخر.
const ARENA = { ox: -9000, x0: -90, x1: 90, z0: -149.4, z1: -.6, circ: [], rects: [], cones: [], zones: [[0, -38], [0, -112], [-46, -75], [46, -75]].map(([x, z]) => ({ x, z, r: 10.5 })) };
{
  const g = new THREE.Group(); g.position.x = ARENA.ox; scene.add(g);
  // أدوات البناء نفسها المستعملة في الطريق، لكن على أرض مستوية ومستقيمة مؤقتًا
  const oldP = P, oldF = frame, lampN = lamps.length; P = (s, d, up = 0) => [d, up, -s];
  frame = (s, d, yaw = 0, y = 0) => { const fx = Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = Math.sin(yaw), f = (x, yy, z) => [d + rx*x - fx*z, y + yy, -s + rz*x - fz*z]; f.s = s; return f; };
  const slab = (m, s0, s1, d0, d1, y, col = W1, T = 12) => bat(m, 0).quad(P(s0, d0, y), P(s0, d1, y), P(s1, d1, y), P(s1, d0, y), col, d0/T, s0/T, d1/T, s1/T);
  const box = (s, d, w, dp, y0, y1, c, m = 'plain') => prism(bat(m, 0), frame(s, d), rect(w, dp), y0, y1, c);
  slab('sand', -62, 700, -600, 500, -.08, hex('#d6cab8'), 30); slab('sand', -90, -62, -600, 500, -.9, W1, 12); slab('pave', -8, -2, -200, 200, -.02, hex('#c9ccd4'), 4); slab('grass', -46, -8, -200, 200, -.03);
  slab('asph', -1, 151, -91, 91, 0, W1, 9);
  // السور والرصيف الأصفر والأسود حول البركيجو
  const wht = hex('#ecebe4'), slat = hex('#9aa1a5'), white = hex('#f1efe9'), gravel = hex('#36383a'), park = [];
  const fenceBox = (s, d, w, l) => { box(s, d, w, l, 0, 1, white); for (const y of [1.15, 1.5, 1.85, 2.2]) box(s, d, Math.max(.08, w * .3), l, y, y + .2, slat); for (let q = -l/2; q <= l/2; q += 5) box(s + (l > w ? q : 0), d, .2, .2, 1, 2.45, slat); };
  const fenceRow = (s, d0, d1) => { box(s, (d0 + d1)/2, d1 - d0, .5, 0, 1, white); for (const y of [1.15, 1.5, 1.85, 2.2]) box(s, (d0 + d1)/2, d1 - d0, .12, y, y + .2, slat); for (let d = d0; d <= d1; d += 5) box(s, d, .2, .2, 1, 2.45, slat); };
  for (const d of [-91.2, 91.2]) fenceBox(75, d, .5, 152); fenceRow(-1.2, -91, -8.6); fenceRow(-1.2, 8.6, 91); fenceRow(151.2, -91, -38.6); fenceRow(151.2, -21.4, 91); gate(frame(-1.2, 0)); gate(frame(151.2, -30));
  const kerbBox = (s, d, w, l) => { const n = Math.max(1, Math.round(l / 2)), m = Math.max(1, Math.round(w / 2)); for (let i = 0; i < n; i++) for (const e of [-1, 1]) box(s - l/2 + (i + .5) * l/n, d + e * (w/2 - .12), .24, l/n, 0, .28, i % 2 ? yel : dark2); for (let i = 0; i < m; i++) for (const e of [-1, 1]) box(s + e * (l/2 - .12), d - w/2 + (i + .5) * w/m, w/m, .24, 0, .28, i % 2 ? yel : dark2); slab('plain', s - l/2 + .2, s + l/2 - .2, d - w/2 + .2, d + w/2 - .2, .24, gravel); ARENA.rects.push({ x0: d - w/2, x1: d + w/2, z0: -s - l/2, z1: -s + l/2 }); };
  const yel = hex('#efb321'), dark2 = hex('#222426'); for (const d of [-90.3, 90.3]) for (let s = 1; s < 150; s += 2) box(s, d, .6, 2, 0, .28, (s >> 1) % 2 ? yel : dark2); for (const s of [.3, 149.7]) for (let d = -89; d < 90; d += 2) box(s, d, 2, .6, 0, .28, ((d + 90) >> 1) % 2 ? yel : dark2);
  // جزر المواقف: شريط طويل بنهايتين عريضتين، مع خطوط المواقف على الجانبين
  const lampP = [], lampC = [], arrow = (s, d, k) => { const b = bat('plain', 0), y = .03, q = (x, z) => [d + x, y, -s - z * k]; const T = (a, c, e) => k > 0 ? b.tri(q(...a), q(...c), q(...e), wht) : b.tri(q(...a), q(...e), q(...c), wht); T([-.22, -2], [.22, -2], [.22, .6]); T([-.22, -2], [.22, .6], [-.22, .6]); T([-.85, .6], [.85, .6], [0, 2.2]); };
  for (const d of [-64, -28, 28, 64]) for (const [a, b] of [[20, 60], [90, 130]]) { const m = (a + b) / 2; kerbBox(m, d, 2.6, b - a - 6.4); for (const s of [a + 1.6, b - 1.6]) kerbBox(s, d, 11.5, 3.2);
    for (let s = a + 3.4; s <= b - 3.2; s += 3.02) for (const e of [-1, 1]) { slab('plain', s - .06, s + .06, d + e * 3.9 - 2.5, d + e * 3.9 + 2.5, .025, wht); if (s < b - 5 && rnd() < (Math.abs(d) > 40 ? .5 : e * d > 0 ? .42 : .16)) park.push([s + 1.5, d + e * 3.8, e > 0 ? 3 : 1]); }
    for (const s of [a + 1.6, a + 13, b - 13, b - 1.6]) tree(s, d + (s < a + 5 || s > b - 5 ? 3 : 0), 2.4); }
  for (const [s, d] of [[40, -28], [110, 28], [40, 64], [110, -64]]) { const p = highMast(s, d, 25); lampP.push(...p); lampC.push(1, .9, .74); pool(s, d, 30, hex('#ffe3b8'), .6); }
  for (const d of [-46, 46]) { arrow(38, d, 1); arrow(112, d, 1); } arrow(50, -9, 1); arrow(100, -9, 1); arrow(50, 9, -1); arrow(100, 9, -1); for (let s = 66; s < 90; s += 0) { for (let d = -84; d < 86; d += 7) slab('plain', 74.9, 75.1, d, d + 3.2, .025, wht); break; }
  // دوائر الدرفت: نقاط مضاعفة
  for (const { x, z, r } of ARENA.zones) for (const [q, w, c] of [[r, .35, yel], [3.2, .2, wht]]) for (let i = 0; i < 56; i++) { if (i % 4 === 3) continue; const a = i/56*6.2832, e = (i+1)/56*6.2832, p = (R, t) => [x + Math.cos(t)*R, .03, z + Math.sin(t)*R]; bat('plain', 0).quad(p(q - w, e), p(q, e), p(q, a), p(q - w, a), c); }
  // الشارع أمام الأبراج
  slab('asph', 160, 172, -500, 400, 0, hex('#e8e8ea'), 9); slab('asph', 176, 188, -500, 400, 0, hex('#e8e8ea'), 9); slab('pave', 172, 176, -500, 400, .06); for (let d = -300; d < 300; d += 16) { tree(174, d); if (d % 48 < 16) { const o = frame; feather(158, d, d % 96 < 48 ? 1 : -1); } }
  lamps.length = lampN;
  // المحيط: الأبراج جنوبًا، البرج الزجاجي غربًا، ذات العماد شرقًا، والبحر شمالًا
  tripoliTower(226, -72, 0); abuLayla(222, 22, 0); glassTower(62, 152, Math.PI / 2); curvedHotel(150, -330, PN); for (const [s, d] of [[52, -262], [88, -300], [14, -292]]) emad(s, d); gridHotel(-14, -210, PN, 60, 40);
  for (let i = 0; i < 6; i++) block(216 + (i % 2) * 26, 88 + i * 27, 20, 20, 34 + rnd() * 12, 0, 'bB'); for (let i = 0; i < 9; i++) block(290 + rnd() * 30, -260 + i * 60, 26, 22, 16 + rnd() * 24, 0, 'bB'); for (let i = 0; i < 4; i++) block(200 + i * 5, -190 - i * 36, 24, 20, 14 + rnd() * 12);
  for (const s of [30, 95]) { box(s, -120, .5, 65, 0, 3, white); } for (let d = -88; d < 200; d += 11) palm(-9 - rnd() * 34, d + rnd() * 5); for (let s = 0; s < 150; s += 13) palm(s, 104 + rnd() * 12); for (let s = 10; s < 150; s += 22) palm(s, -100 - rnd() * 8);
  P = oldP; frame = oldF;
  for (const [k, b] of chunks) { const m = k.split('|')[0], me = new THREE.Mesh(b.geo(), MAT[m]); if (m === 'pool') { me.renderOrder = 2; glows.push(me); } if (['asph', 'kerb', 'plain', 'pave'].includes(m)) me.receiveShadow = true; g.add(me); } chunks.clear();
  { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(lampP, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(lampC, 3)); const p = new THREE.Points(q, new THREE.PointsMaterial({ size: 7, map: glowTex, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); g.add(p); glows.push(p); }
  // السيارات الواقفة مجمّعة لتخفيف الحمل
  { const M = new THREE.Matrix4(), v = new THREE.Vector3(), cols = ['#f4f4f0', '#c3c8cb', '#8a94a0', '#1b1e21', '#7b2d2a', '#2d4a66', '#c9bda6', '#e0801c'].map(hex), sets = new Map(), kit = ['nawras', 'yasmin', 'zaytuna', 'marsa', 'waha', 'atiq', 'moza', 'tahiya'].map(ci);
    const bake = (key, mat, geo, c) => { let o = sets.get(key); if (!o) sets.set(key, o = { mat, position: [], normal: [], uv: [], color: [] }); const A = geo.attributes; for (let i = 0; i < A.position.count; i++) { v.fromBufferAttribute(A.position, i).applyMatrix4(M); o.position.push(v.x, v.y, v.z); v.fromBufferAttribute(A.normal, i).transformDirection(M); o.normal.push(v.x, v.y, v.z); if (A.uv && !c) o.uv.push(A.uv.getX(i), A.uv.getY(i)); if (c) o.color.push(...c); else if (A.color) o.color.push(A.color.getX(i), A.color.getY(i), A.color.getZ(i)); } };
    const pm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .22, metalness: .4 });
    park.forEach(([s, d, sd], i) => { const m = i % 11 === 6 ? VAN : CARS[kit[i * 5 % 8]], q = carGeo(m); M.makeRotationY([0, -Math.PI/2, Math.PI, Math.PI/2][sd]).setPosition(d, 0, -s); bake('p', pm, q.paint, cols[i * 3 % 8]); bake('d', darkM, q.dark); bake('t' + m.id, q.off, q.decal); bake('w' + m.rim, rimMat(m.rim)[0], q.w4);
      for (const o of [-1.4, 0, 1.4]) ARENA.circ.push({ x: d + (sd % 2 ? o : 0), z: -s + (sd % 2 ? 0 : o), r: .88 }); });
    for (const [k, o] of sets) { const q = new THREE.BufferGeometry(); for (const [n, w] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) if (o[n].length) q.setAttribute(n, new THREE.Float32BufferAttribute(o[n], w)); const e = new THREE.Mesh(q, o.mat); if (k[0] === 't') e.renderOrder = 1; if (k === 'p') e.castShadow = true; g.add(e); } }
  // أقماع تسقط عند لمسها
  const cb = new Batch(), or = hex('#ff6a1f'); prism(cb, ID, rect(.5, .5), 0, .06, or); prism(cb, ID, ngon(8, .19), .06, .32, or, { top: .68 }); prism(cb, ID, ngon(8, .13), .32, .5, W1, { top: .68 }); prism(cb, ID, ngon(8, .088), .5, .75, or, { top: .4 });
  const CN = [[38, 0], [112, 0], [75, -46], [75, 46], ...[58, 66.5, 75, 83.5, 92].map(s => [s, 0]), [12, -20], [12, -14], [138, 14], [138, 20], [10, 48], [10, 53]]; const cones = new THREE.InstancedMesh(cb.geo(), MAT.plain, CN.length); cones.frustumCulled = false; g.add(cones);
  const cm = new THREE.Matrix4(), cq = new THREE.Quaternion(), ce = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), cp = new THREE.Vector3();
  ARENA.drawCones = () => { ARENA.cones.forEach((c, i) => { ce.set(0, c.a, 0); cq.setFromEuler(ce); if (c.f) cq.multiply(new THREE.Quaternion().setFromAxisAngle(cp.set(1, 0, 0), -c.f * 1.45)); cones.setMatrixAt(i, cm.compose(cp.set(c.x, c.f * .14 + c.y, c.z), cq, one)); }); cones.instanceMatrix.needsUpdate = true; };
  ARENA.resetCones = () => { ARENA.cones = CN.map(([s, d]) => ({ x: d, z: -s, y: 0, vx: 0, vz: 0, vy: 0, f: 0, a: 0, hit: 0 })); ARENA.drawCones(); }; ARENA.resetCones();
  // آثار الإطارات
  const N = 1100, sg = new THREE.BufferGeometry(), sp = new Float32Array(N * 18); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); const sm = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ color: 0x0c0c0d, transparent: true, opacity: .5, depthWrite: false, side: THREE.DoubleSide })); sm.frustumCulled = false; sm.renderOrder = 1; g.add(sm); let si = 0;
  ARENA.skid = (a, b, px, pz) => { const w = .1, y = .04, o = si * 18, q = [a[0]-px*w, y, a[1]-pz*w, a[0]+px*w, y, a[1]+pz*w, b[0]+px*w, y, b[1]+pz*w, a[0]-px*w, y, a[1]-pz*w, b[0]+px*w, y, b[1]+pz*w, b[0]-px*w, y, b[1]-pz*w]; sp.set(q, o); si = (si + 1) % N; const at2 = sg.attributes.position; at2.needsUpdate = true; };
  ARENA.clearSkid = () => { sp.fill(0); si = 0; sg.attributes.position.needsUpdate = true; };
  // الدخان
  const K = 90, parts = Array.from({ length: K }, () => ({ l: 0, x: 0, y: -50, z: 0, vx: 0, vz: 0 })), kg = new THREE.BufferGeometry(); kg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(K * 3), 3)); kg.setAttribute('k', new THREE.BufferAttribute(new Float32Array(K * 2), 2)); let ki = 0;
  const km = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: glowTex }, c: { value: new THREE.Color('#f1ece6') }, h: { value: 800 } }, vertexShader: 'attribute vec2 k;varying float a;uniform float h;void main(){a=k.x;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=min(k.y*h/max(1.,-p.z),h*.5);gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform sampler2D t;uniform vec3 c;varying float a;void main(){gl_FragColor=vec4(c,texture2D(t,gl_PointCoord).a*a);}' }); const smoke = new THREE.Points(kg, km); smoke.frustumCulled = false; smoke.renderOrder = 4; g.add(smoke);
  ARENA.puff = (x, z, vx, vz) => { Object.assign(parts[ki], { l: 1, x, y: .25, z, vx: vx * .2 + (Math.random() - .5) * 1.4, vz: vz * .2 + (Math.random() - .5) * 1.4 }); ki = (ki + 1) % K; };
  ARENA.smoke = (dt, h) => { km.uniforms.h.value = h; km.uniforms.c.value.set(NIGHT > .8 ? '#8f98ac' : '#f1ece6'); const p = kg.attributes.position, k = kg.attributes.k; parts.forEach((q, i) => { if (q.l > 0) { q.l -= dt / 1.15; q.x += q.vx * dt; q.z += q.vz * dt; q.y += dt * 1.1; } const l = Math.max(0, q.l); p.setXYZ(i, q.x, q.y, q.z); k.setXY(i, l * .42, 1.1 + (1 - l) * 3.4); }); p.needsUpdate = k.needsUpdate = true; };
  ARENA.group = g; g.traverse(o => { if (o !== g) { o.updateMatrix(); o.matrixAutoUpdate = false; } });
}
const angd = a => Math.atan2(Math.sin(a), Math.cos(a));
// خطوة القيادة. c: x z yaw (اتجاه السيارة) beta (اتجاه الحركة) v السرعة
function arenaDrive(c, st, brk, hb, dt, ev) { const m = c.m, vm = 20.5 * m.v / 63, acc = 9 + (m.a - 12) * .45; let slip = angd(c.yaw - c.beta);
  if (c.v > 6 && hb && Math.abs(st) > .25) c.drift = true; if (c.drift && ((Math.abs(slip) < .1 && Math.abs(st) < .2 && !hb) || c.v < 3.5)) c.drift = false;
  if (brk) c.v = c.v > .4 ? c.v - 22 * dt : Math.max(-7, c.v - 7 * dt); else if (c.v < 0) c.v += 15 * dt; else c.v += c.thr === 0 ? -Math.min(c.v, 3.2 * dt) : acc * (1 - (c.v / vm) ** 2) * dt;
  if (c.v > 0) c.v = Math.max(0, c.v - (Math.abs(Math.sin(slip)) * 6.6 + (hb ? 5 : 0)) * dt);
  const rate = st * (c.drift ? (hb ? 2.35 : 1.75) : 1.95) * Math.min(1.1, m.g) * c.v / (Math.abs(c.v) + 4.2) * 1.3; c.w = lerp(c.w || 0, rate, 1 - Math.exp(-dt * (c.drift ? 6 : 10)));
  let w = c.w; if (Math.abs(slip) > .95 && Math.sign(slip) === Math.sign(w)) w *= Math.max(0, 1 - (Math.abs(slip) - .95) * 4); c.yaw += w * dt; slip = angd(c.yaw - c.beta);
  if (c.v < .5) c.beta = c.yaw; else c.beta += slip * (1 - Math.exp(-dt * (c.drift ? (hb ? 1.5 : 2.1) : 9)));
  let vx = Math.sin(c.beta) * c.v, vz = -Math.cos(c.beta) * c.v; c.x += vx * dt; c.z += vz * dt;
  // التصادم: دائرتان للسيارة أمامًا وخلفًا
  let hit = 0, hx = 0, hz = 0, near = 9; const R = m.W / 2, F = m.L / 2 - R; const push = (nx, nz, pen, px, pz, sgn) => { c.x += nx * pen; c.z += nz * pen; const vn = vx * nx + vz * nz; if (vn < 0) { hit = Math.max(hit, -vn); hx = px; hz = pz; vx -= nx * vn * 1.3; vz -= nz * vn * 1.3; const rx = Math.sin(c.yaw) * sgn, rz = -Math.cos(c.yaw) * sgn; c.yaw += (rx * nz - rz * nx) * Math.min(.05, -vn * .006); } };
  for (const s of [1, -1]) { const px = c.x + Math.sin(c.yaw) * F * s, pz = c.z - Math.cos(c.yaw) * F * s;
    if (px < ARENA.x0 + R) push(1, 0, ARENA.x0 + R - px, px - R, pz, s); if (px > ARENA.x1 - R) push(-1, 0, px - ARENA.x1 + R, px + R, pz, s); if (pz < ARENA.z0 + R) push(0, 1, ARENA.z0 + R - pz, px, pz - R, s); if (pz > ARENA.z1 - R) push(0, -1, pz - ARENA.z1 + R, px, pz + R, s);
    for (const o of ARENA.circ) { const dx = px - o.x, dz = pz - o.z, l = Math.hypot(dx, dz) || .01, g = l - o.r - R; near = Math.min(near, g); if (g < 0) push(dx / l, dz / l, -g, o.x + dx / l * o.r, o.z + dz / l * o.r, s); }
    for (const o of ARENA.rects) { const qx = clamp(px, o.x0, o.x1), qz = clamp(pz, o.z0, o.z1), dx = px - qx, dz = pz - qz, l = Math.hypot(dx, dz), g = l - R; if (l < .001) { const e = [px - o.x0, o.x1 - px, pz - o.z0, o.z1 - pz], k = e.indexOf(Math.min(...e)); push([-1, 1, 0, 0][k], [0, 0, -1, 1][k], e[k] + R, px, pz, s); near = 0; continue; } near = Math.min(near, g); if (g < 0) push(dx / l, dz / l, -g, qx, qz, s); }
    for (const o of ARENA.cones) if (!o.hit && Math.hypot(px - o.x, pz - o.z) < R + .2) { o.hit = 1; o.vx = vx * .8 + (Math.random() - .5) * 3; o.vz = vz * .8 + (Math.random() - .5) * 3; o.vy = 2 + Math.random() * 2; ev.cone = true; } }
  if (hit > .01) { const sp = Math.hypot(vx, vz), back = vx * Math.sin(c.yaw) - vz * Math.cos(c.yaw) < 0; c.v = back ? -Math.min(4, sp) : sp; c.beta = back ? c.yaw : (sp > .5 ? Math.atan2(vx, -vz) : c.yaw); ev.hit = hit; ev.at = [hx, hz]; }
  let mv = false; for (const o of ARENA.cones) if (o.hit && (o.f < 1 || Math.abs(o.vx) + Math.abs(o.vz) > .05)) { mv = true; o.f = Math.min(1, o.f + dt * 5); o.vy -= 12 * dt; o.y = Math.max(0, o.y + o.vy * dt); o.x = clamp(o.x + o.vx * dt, -89, 89); o.z = clamp(o.z + o.vz * dt, -149, -1); o.a += o.vx * dt; const k = Math.exp(-dt * 2.4); o.vx *= k; o.vz *= k; } if (mv) ARENA.drawCones();
  c.slip = angd(c.yaw - c.beta); ev.near = near; ev.zone = ARENA.zones.some(z => Math.hypot(c.x - z.x, c.z - z.z) < z.r + .8);
  if (c.v > 4 && (Math.abs(c.slip) > .17 || hb)) { const rx = Math.cos(c.yaw), rz = Math.sin(c.yaw), bz = m.wz[1]; const now = [-1, 1].map(e => [c.x + rx * e * (R - .12) - Math.sin(c.yaw) * bz, c.z + rz * e * (R - .12) + Math.cos(c.yaw) * bz]); c.skT = (c.skT || 0) + dt; if (c.sk && c.skT > .03) { now.forEach((p, i) => ARENA.skid(c.sk[i], p, rx, rz)); c.sk = now; c.skT = 0; if (Math.random() < .55 + Math.abs(c.slip)) { const p = now[Math.random() * 2 | 0]; ARENA.puff(p[0], p[1], vx, vz); } } else if (!c.sk) c.sk = now; } else c.sk = null; }
