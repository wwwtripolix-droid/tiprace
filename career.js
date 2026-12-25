// المسيرة: تبدأ بسيارة ضعيفة من غرغور، وتفوز، وتفتح الأحياء والسيارات حتى تصير ملك طرابلس
const CAREER = (() => { let X = null, tab = 0; const $ = i => document.getElementById(i), hyp = Math.hypot;
  // الحي، السيارة الجائزة، المكافأة، السباقات: [الاسم، الشرط، إعدادات الوضع، هل فاز]
  const top = n => G => !(G.line === false && /race|air/.test(X.save.mode)) && G.place > 0 && G.place <= n, dash = (a, b, k) => ({ dash: [a, b, k], s: { mode: 'city' } });
  const CH = [
    ['غرغور', 'yasmin', 250, [
      ['مشوار باب عكارة', 'اوصل قبل ما يخلص الوقت', dash('غرغور', 'باب عكارة', 1.35)],
      ['لفة المنتزه', 'اوصل قبل ما يخلص الوقت', dash('باب عكارة', 'منتزه غرغور', 1.25)],
      ['نفس طويل', 'سق 1.5 كم على طريق الشط بلا عطل', { s: { mode: 'endless', style: 'calm' }, ok: G => G.dist >= 1500 }]]],
    ['وسط المدينة', 'zaytuna', 400, [
      ['من بن عاشور إلى ساحة العلم', 'اوصل قبل ما يخلص الوقت', dash('شارع بن عاشور', 'ساحة العلم', 1.2)],
      ['الحق الشربة', 'اوصل والشربة سخونة أو دافية', { s: { mode: 'iftar' }, ok: G => G.ift === 'hot' || G.ift === 'warm' }],
      ['أول دراق', 'اسبق حمادي', { s: { mode: 'drag', dlen: 402, dlv: 0 }, ok: () => DRAG.win }]]],
    ['طريق الشط', 'marsa', 600, [
      ['سباق الشط', 'المركز الثالث أو أفضل', { s: { mode: 'race', dir: 'out' }, ok: top(3) }],
      ['زحمة الشط', 'سق 3 كم وسط الزحمة', { s: { mode: 'endless', style: 'traffic' }, ok: G => G.dist >= 3000 }],
      ['الشط راجع', 'المركز الثاني أو أفضل', { s: { mode: 'race', dir: 'back' }, ok: top(2) }]]],
    ['البركيجو والجبل', 'saqr', 900, [
      ['حلبة الدرفت', 'المركز الثاني أو أفضل', { s: { mode: 'circ' }, ok: top(2) }],
      ['نزول الجبل', 'المركز الثاني أو أفضل', { s: { mode: 'mount' }, ok: top(2) }],
      ['دراق الليل', 'اسبق الخصم الثاني', { s: { mode: 'drag', dlen: 402, dlv: 1, time: 'night' }, ok: () => DRAG.win }]]],
    ['الدائري الثالث', 'fahd', 1300, [
      ['خمسة كيلو', 'المركز الثالث أو أفضل', { s: { mode: 'ring', rlen: 's' }, ok: top(3) }],
      ['من السراي إلى الدائري', 'اوصل قبل ما يخلص الوقت', dash('السراي الحمراء', 'جزيرة النخيل', 1.05)],
      ['عشرة كيلو', 'المركز الثاني أو أفضل', { s: { mode: 'ring', rlen: 'm' }, ok: top(2) }]]],
    ['المطار', 'barq', 2500, [
      ['سباق معيتيقة', 'المركز الثاني أو أفضل', { s: { mode: 'air', air: 'mji', airk: 'race' }, ok: top(2) }],
      ['دراق المدرج', 'اسبق الخصم الرابع', { s: { mode: 'drag', dlen: 402, dlv: 3, time: 'dusk' }, ok: () => DRAG.win }],
      ['ملك طرابلس', 'المركز الأول في سباق المطار العالمي', { s: { mode: 'air', air: 'tip', airk: 'race' }, ok: top(1) }]]]];
  const S = () => X.save.crr = X.save.crr || { w: {}, got: ['nawras'], cid: 'nawras' }, wins = c => CH[c][3].reduce((n, _, i) => n + (S().w[c + '-' + i] ? 1 : 0), 0), open = c => X.save.vip || !c || wins(c - 1) >= 2, car = id => CARS.find(c => c.id === id) || CARS[0];
  const T = { ev: null, left: 0, bind: x => { X = x; }, CH, wins, open };
  T.now = () => { for (let c = 0; c < CH.length; c++) if (wins(c) < 3 && open(c)) return c; return CH.length - 1; };
  T.card = c => { tab = c === undefined ? T.now() : c; const s = S(), [n, rw, coins, E] = CH[tab], op = open(tab), card = $('card'), tot = CH.reduce((a, _, i) => a + wins(i), 0); card.className = 'crr';
    card.innerHTML = `<h2>المسيرة <small>${tot} من ${CH.length * 3}</small></h2><div class="ch">${CH.map((q, i) => `<button data-c="${i}" aria-pressed="${i === tab}" class="${open(i) ? '' : 'lk'}"><b>${q[0]}</b><i>${[0, 1, 2].map(k => `<u class="${s.w[i + '-' + k] ? 'f' : ''}"></u>`).join('')}</i></button>`).join('')}</div>${op ? `<div class="ev">${E.map(([t, g], i) => `<button data-e="${i}"><b>${t}</b><span>${g}</span><em>${s.w[tab + '-' + i] ? '✓ فزت' : 'العب'}</em></button>`).join('')}</div><p class="note">${wins(tab) > 2 ? `أكملت ${n}، والسيارة «${car(rw).name}» صارت لك.` : `فز بسباقين ليُفتح الحي التالي، وبالثلاثة تربح «${car(rw).name}».`}</p>` : `<p class="note">هذا الحي مقفول. فز بسباقين في ${CH[tab - 1][0]} لتفتحه.</p>`}<div class="gr"><span>سيارتك</span>${s.got.map(id => `<button data-g="${id}" aria-pressed="${id === s.cid}">${car(id).name}</button>`).join('')}</div><button class="p" id="ok">رجوع</button>`;
    card.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.c) T.card(+b.dataset.c); else if (b.dataset.g) { s.cid = b.dataset.g; X.store(); T.card(tab); } else if (b.dataset.e) { card.onclick = null; T.go(tab, +b.dataset.e); } else if (b.id === 'ok') { card.onclick = null; if (X.G.state === 'end') X.menu(); else $('over').hidden = true; } }; $('over').hidden = false; };
  // نحفظ اختيارات اللاعب العادية ونرجعها بعد المسيرة
  const KEY = ['mode', 'time', 'dir', 'style', 'rlen', 'air', 'airk', 'dlen', 'dlv', 'car', 'cid'];
  T.go = (c, i) => { const sv = X.save, o = CH[c][3][i][2]; if (!T.bak) { T.bak = {}; for (const k of KEY) T.bak[k] = sv[k]; } sv.cid = S().cid; sv.car = Math.max(0, CARS.findIndex(q => q.id === sv.cid)); Object.assign(sv, { time: c % 2 ? 'dusk' : 'day' }, o.s); T.ev = { c, i, o, ok: o.ok, done: false }; $('over').hidden = true; X.ready(); X.start(); };
  T.end = () => { if (!T.bak) return; const sv = X.save; for (const k of KEY) if (T.bak[k] === undefined) delete sv[k]; else sv[k] = T.bak[k]; T.bak = null; T.ev = null; X.store(); };
  // بداية المشوار: من حي إلى حي
  T.begin = me => { const e = T.ev; if (!e) return; e.done = false; if (!e.o.dash) return; const [a, b, k] = e.o.dash, A = CITY.places.find(p => p.n === a), B = CITY.places.find(p => p.n === b); Object.assign(me, { x: A.x, z: A.z, v: 0 }); CITY.rescue(me); CITY.warm(me); CITY.spawn(me, CITY.cars.length); e.B = B; CITY.goTo(B); CITY.path = CITY.route(me); const d = Math.max(CITY.left(me) || 0, hyp(B.x - me.x, B.z - me.z) * 1.15); e.len = d; T.left = Math.ceil((d / 17 + 8) * k); e.lim = T.left; X.say(`إلى ${b}`, `${(d / 1000).toFixed(1)} كم في ${T.left} ثانية`, '#ffcf5c'); };
  T.step = (dt, me, on) => { const e = T.ev; if (!e || !e.B || e.done || !on) return; if (CITY.dest !== e.B) { CITY.goTo(e.B); CITY.path = CITY.route(me); } T.left -= dt; if (T.left < 10 && Math.ceil(T.left) !== Math.ceil(T.left + dt)) X.beep(T.left < 4 ? 900 : 620, .07); const win = hyp(e.B.x - me.x, e.B.z - me.z) < Math.max(26, e.B.r); if (win || T.left <= 0) { e.win = win; X.G.dist = X.G.dist || 0; X.finish(win); } };
  T.clock = () => { const t = Math.max(0, Math.ceil(T.left)); return T.ev && T.ev.o.dash ? `${t / 60 | 0}:${String(t % 60).padStart(2, '0')}` : null; };
  // النتيجة: تُضاف فوق بطاقة الوضع، أو بطاقة خاصة للمشوار
  T.result = () => { const e = T.ev; if (!e || e.done) return; e.done = true; const s = S(), k = e.c + '-' + e.i, win = !!(e.o.dash ? e.win : e.ok(X.G, X.save.best)) && !(X.me().wreck && !e.o.s.mode.match(/endless/)), first = win && !s.w[k], [n, rw, coins, E] = CH[e.c]; let got = null, nx = null; if (first) { const was = e.c + 1 < CH.length && open(e.c + 1); s.w[k] = 1; X.save.coins += coins; if (e.c + 1 < CH.length && !was && open(e.c + 1)) nx = CH[e.c + 1][0]; if (wins(e.c) > 2 && !s.got.includes(rw)) { s.got.push(rw); s.cid = rw; X.save.own[rw] = 1; got = car(rw).name; } } X.store();
    const card = $('card'), h = `<div class="cw ${win ? 'ok' : ''}"><b>${win ? got && e.c === CH.length - 1 ? 'أنت ملك طرابلس!' : 'فزت: ' + E[e.i][0] : 'لم تنجح هذه المرة'}</b><span>${win ? first ? `+${coins} نقود` : 'فزت بها من قبل' : E[e.i][1]}</span>${got ? `<span>ربحت سيارة «${got}»</span>` : ''}${nx ? `<span>انفتح حي جديد: ${nx}</span>` : ''}</div>`;
    if (e.o.dash) { card.className = 'res'; card.innerHTML = `<h2>${win ? 'وصلت!' : 'خلص الوقت'}</h2><dl><dt>المسافة</dt><dd>${(e.len / 1000).toFixed(1)} كم</dd><dt>الزمن</dt><dd>${Math.round(e.lim - Math.max(0, T.left))} ث</dd><dt>الوقت المسموح</dt><dd>${e.lim} ث</dd></dl><button class="p" id="again"></button><button id="home">القائمة</button>`; $('home').onclick = X.menu; X.show('over'); }
    const hd = card.querySelector('h2'); hd.insertAdjacentHTML('afterend', h); const ag = $('again'), hm = $('home'); if (ag) { ag.textContent = win ? 'أكمل المسيرة' : 'أعد المحاولة'; ag.onclick = win ? () => T.card() : () => T.go(e.c, e.i); } if (hm && !win) { hm.textContent = 'المسيرة'; hm.onclick = () => T.card(e.c); } if (win) { X.beep(660, .12); setTimeout(() => X.beep(990, .3), 130); } };
  return T; })();
/* ---------- رأي المجرّبين: تقييم وملاحظات مع قياس الأداء، ويختار اللاعب لمن يرسلها ---------- */
const VOICE = (() => { const $ = i => document.getElementById(i), P = {}, E = []; let X = null, S = { r: 0, t: [] }; addEventListener('error', e => { if (e.message && E.length < 6 && !E.includes(e.message)) E.push(String(e.message).slice(0, 120)); });
  const TG = ['التقطيع والثقل', 'التحكم والتوجيه', 'شيء علق أو تعطل', 'السيارات', 'المباني والشوارع', 'صعبة', 'سهلة', 'الصوت', 'القوائم', 'الكلام والترجمة'];
  const NM = { city: 'الجولة الحرة', iftar: 'سباق الشربة', ring: 'الدائري', race: 'سباق', endless: 'بلا نهاية', pass: 'اجتياز', drag: 'دراق', air: 'المطار', circ: 'حلبة الدرفت', mount: 'الجبل', street: 'درفت شوارع', drift: 'درفت البركيجو', free: 'البركيجو الحر', bus: 'ميكروباص' };
  const tick = (m, raw) => { const p = P[m] = P[m] || { n: 0, t: 0, lo: 0 }; p.n++; p.t += raw; if (raw > .05) p.lo++; };
  const perf = () => Object.entries(P).filter(([, p]) => p.n > 120).map(([m, p]) => `${NM[m] || m}: ${Math.round(p.n / p.t)} إطار/ث، تقطيع ${Math.round(p.lo / p.n * 100)}%`);
  const text = () => { const u = navigator.userAgent, d = (u.match(/\(([^)]*)\)/) || [])[1] || ''; return ['رأيي في لعبة سباق طرابلس', `التقييم: ${S.r || '—'} من 10`, S.t.length ? `أزعجني: ${S.t.join('، ')}` : '', S.m ? `ملاحظتي: ${S.m}` : '', '', `الجهاز: ${d.slice(0, 70)}`, `المتصفح: ${(u.match(/(Chrome|Firefox|Version)\/[\d]+/) || [''])[0]}`, `الشاشة: ${innerWidth}×${innerHeight} ×${(devicePixelRatio || 1).toFixed(1)}`, `الجودة: ${X.save.set.q === 'high' ? 'عالية' : 'خفيفة'}`, ...perf(), E.length ? 'أخطاء: ' + E.join(' | ') : ''].filter((l, i) => l || i === 4).join('\n'); };
  const open = back => { const c = $('card'), draw = () => { c.className = 'vce'; c.innerHTML = `<h2>رأيك في اللعبة</h2><div class="rt" role="radiogroup" aria-label="التقييم من 10">${Array.from({ length: 10 }, (_, i) => `<button data-r="${i + 1}" aria-pressed="${S.r === i + 1}">${i + 1}</button>`).join('')}</div><p class="note">ما أكثر شيء أزعجك؟</p><div class="tg">${TG.map(t => `<button data-t="${t}" aria-pressed="${S.t.includes(t)}">${t}</button>`).join('')}</div><textarea id="vm" rows="2" maxlength="400" placeholder="اكتب ملاحظتك هنا"></textarea><p class="note">تُضاف إلى رسالتك سرعة اللعبة ونوع هاتفك، ولا يُرسل شيء إلا حين ترسله أنت.</p><button class="p" id="vs">أرسل بواتساب</button><button id="vc">انسخ الرسالة</button><button id="ok">رجوع</button>`; $('vm').value = S.m || ''; $('vm').oninput = e => { S.m = e.target.value; }; };
    draw(); c.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.r) { S.r = +b.dataset.r; draw(); } else if (b.dataset.t) { const t = b.dataset.t; S.t = S.t.includes(t) ? S.t.filter(q => q !== t) : [...S.t, t]; draw(); } else if (b.id === 'vs') window.open('https://wa.me/?text=' + encodeURIComponent(text()), '_blank', 'noopener'); else if (b.id === 'vc') { navigator.clipboard ? navigator.clipboard.writeText(text()).then(() => { b.textContent = 'نُسخت'; }, () => { b.textContent = 'لم تُنسخ'; }) : 0; } else if (b.id === 'ok') { c.onclick = null; back(); } }; $('over').hidden = false; };
  return { bind: x => { X = x; }, open, tick, text, P }; })();
