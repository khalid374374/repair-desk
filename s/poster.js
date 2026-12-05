/* بانر العروض كبوستر (خالد 2026-11-20، أفكار من تطبيق "وصلة"): نفس الملف في المتجر (site/s) والكاشير (renderer، صفحة البانر)
   علشان المعاينة تبقى بالظبط زي اللي العميل بيشوفه. ES5 (الآيفونات القديمة). اختبار tests/poster-sync.test.mjs بيتأكد إن النسختين زي بعض.
   bn ("فول كاستمايز" 2026-11-21/22، كل حاجة اختيارية وليها افتراضي):
     st: card | p1 شرايط | p2 نقط ونجمة | p3 كشّاف | p4 موجات | p5 فقاعات | p6 نيون
     col: '' | shop | custom | red | navy | night | green | purple | orange — c1/c2: ألوان custom — bg: صورة خلفية، dim: غمقان الكلام 0..80
     pp: l | n — pf: raw | card | circle — pz: 70..140
     stk: pct | amt | new | none — sks: '' | circle | rect | tag — skc: '' | y | r | w | g — skw
     hs: 80..140 — was — cta + cs (s|m|l) + cc ('' | w | o | y | n) — tm + ts (box|line)
     الحركة: anim (الكل) + mbg الخلفية + mpr المنتج بيطفو + mst الستيكر بيتحرك (msk: pop بينطّ | jel بيتمط) + msh لمعة العنوان (افتراضي في الكشّاف بس)
     shc: لون اللمعة ('' دهبي | SHC) — prc: لون السعر ('' أبيض | HW | HG | #لون) + prs: السعر بلمعة (خالد 2026-12-05: "الوان أكتر ... وطبعا السعر معاها")
     rot: يقلب كل 0|3|5|8 ثواني — ps: صور الإعلانات [{ im, go }] و pm: mix | only
     ov: { <id المنتج>: شكل العرض ده لوحده } (2026-11-22: "أعدّل البانر لكل إعلان لوحده")
     ad: { s: الإعلانين اللي جنب البانر, w: الإعلان العريض } كل واحد ليه شكله لوحده (نفس المفاتيح + ov بتاعه)، خالد 2026-11-28: "مقدرش أفصل بين البانر والجانبي".
       null = زي البانر بالظبط (المحلات اللي لسه ماعدّلتش، والنسخ القديمة)
     lay: مقاسات وأماكن لكل جهاز لوحده (خالد 2026-11-22: "بانر الكمبيوتر يبقى ليه تعديلات لوحده"، وبيتسحب بالماوس في صفحة البانر)
       { m: موبايل, d: كمبيوتر, s: إعلان جانبي, w: إعلان عريض (2026-11-27، إعلانات الكمبيوتر بنظام البانر) } وكل واحد { <عنصر>: [x, y, حجم%], g: المسافة بين السطور, w: عرض الكلام% }
       العناصر ELS. x/y بالبكسل على مقاس مرجعي (عرض البانر من جوه = 360 على الموبايل و1112 على الكمبيوتر، والطول على الكمبيوتر بكسل عادي) فبيتكبّروا مع البانر */
(function (W) {
  var PAL = { red: ['#c92a43', '#ee6a35'], navy: ['#0d2557', '#1d4fb8'], night: ['#1a1033', '#3a1c5c'], green: ['#0b6b3a', '#139a6a'], purple: ['#4a2196', '#7c4ddb'], orange: ['#a53d06', '#d9620b'] };
  var DEF = { p1: 'red', p2: 'navy', p3: 'night', p4: 'purple', p5: 'orange', p6: 'night' };
  var STYLES = ['card', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6'];
  var PAGES = ['svc', 'repair', 'bill', 'trade', 'wish'];   // صفحات المتجر اللي البوستر الصورة يقدر يفتحها
  var KEYS = ['st', 'col', 'c1', 'c2', 'bg', 'dim', 'pp', 'pf', 'pz', 'stk', 'sks', 'skc', 'skw', 'hs', 'was', 'cta', 'cs', 'cc', 'tm', 'ts', 'anim', 'mbg', 'mpr', 'mst', 'msk', 'msh', 'shc', 'prc', 'prs', 'lay'];
  /* المقاسات: m موبايل (360 عرض)، d كمبيوتر (1112)، s إعلان جانبي (تصميم الموبايل على لوحة 360 × 180)، w إعلان عريض (تصميم الكمبيوتر على لوحة 1112 × 200).
     الإعلانين بيتصغّروا/بيتكبّروا على قد مكانهم (store.js pvFit) فبيطلعوا زي المعاينة بالظبط */
  var DEVS = ['m', 'd', 's', 'w'], AD = { s: [360, 180], w: [1112, 200] };
  /* البانر الكبير على الكمبيوتر بمقاس تصميم ثابت (خالد 2026-11-28: "تعبت من الجزء ده": المعاينة كانت 1112 × 262 والمتجر 878 × 320 فالأماكن والأحجام مختلفة).
     المتجر بيرسمه بالمقاس ده وبيكبّره/يصغّره كله على عرض مكانه (zoom)، ومعاينة الكاشير بنفس المقاس، فبيطلعوا زي بعض على أي شاشة.
     side: جنبه الإعلانين (= اللي كان بيبان على شاشة 1536)، full: بعرض الصفحة */
  var DESK = { side: [1112, 405], full: [1112, 262] };
  var ELS = ['sub', 'h', 'pr', 'tm', 'cta', 'prod', 'stk', 'stt'];   // stt: كلام الستيكر (حجم بس)   // اللي يتعدّل لكل عرض لوحده
  var IMG = /^poster-[0-9a-f]{8}\.(webp|jpg|png)$/, HEX = /^#[0-9a-f]{6}$/i, PID = /^[\w-]{1,40}$/;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  // لون المحل: الفاتح زي ما هو والغامق أغمق 35% (من غير color-mix علشان الآيفون القديم)
  function dark(hex, k) { var m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '')); if (!m) return '#0d2557'; var n = parseInt(m[1], 16), f = function (v) { return Math.max(0, Math.round(v * (1 - k))); }; return '#' + ((1 << 24) + (f(n >> 16 & 255) << 16) + (f(n >> 8 & 255) << 8) + f(n & 255)).toString(16).slice(1); }
  /* لون المحل الفاتح (زي الأصفر) مع كلام البانر الأبيض كان مش باين (2026-11-27، الوضوح 2.1): بناخد درجة أغمق من نفس اللون لحد ما الأبيض يبقى واضح (4.5+).
     الألوان الغامقة (الأزرق والأخضر الغامق...) زي ما هي بالظبط */
  function lum(hex) { var m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '')); if (!m) return 0; var n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255].reduce(function (s, v, i) { v /= 255; v = v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); return s + v * [0.2126, 0.7152, 0.0722][i]; }, 0); }
  function forWhite(hex) { if (!/^#?[0-9a-f]{6}$/i.test(String(hex || ''))) return hex; var k = 0, c = hex; while (lum(c) > 0.18 && k < 0.8) { k += 0.05; c = dark(hex, k); } return c; }
  function one(v, list, d) { return list.indexOf(v) >= 0 ? v : d; }
  function num(v, a, b, d) { v = Math.round(+v); return v >= a && v <= b ? v : d; }
  function lay(v) {
    var o = { m: {}, d: {}, s: {}, w: {} }; if (!v || typeof v !== 'object') return o;
    DEVS.forEach(function (dv) {
      var src = v[dv], r = {}; if (!src || typeof src !== 'object') return;
      ELS.forEach(function (e) { var a = src[e]; if (Object.prototype.toString.call(a) !== '[object Array]') return; var x = num(a[0], -700, 700, 0), y = num(a[1], -300, 300, 0), k = num(a[2], 40, 250, 100); if (x || y || k !== 100) r[e] = [x, y, k]; });
      var g = num(src.g, 0, 40, -1), w = num(src.w, 30, 100, 0); if (g >= 0) r.g = g; if (w) r.w = w; o[dv] = r;
    });
    return o;
  }
  // المتغيرات اللي poster.css بيقراها: --mx-h / --my-h / --mk-h (موبايل) و --dx-h ... (كمبيوتر)
  function layVars(l) {
    var s = ''; DEVS.forEach(function (dv) { var r = l[dv] || {}; ELS.forEach(function (e) { var a = r[e]; if (!a) return; if (a[0]) s += ';--' + dv + 'x-' + e + ':' + a[0]; if (a[1]) s += ';--' + dv + 'y-' + e + ':' + a[1]; if (a[2] !== 100) s += ';--' + dv + 'k-' + e + ':' + a[2] / 100; }); if (r.g != null) s += ';--' + dv + 'g:' + r.g; if (r.w) s += ';--' + dv + 'w:' + r.w; });
    return s;
  }
  function style(bn) {
    var st = one(bn.st, STYLES, 'card');
    return { st: st, col: PAL[bn.col] || bn.col === 'shop' || (bn.col === 'custom' && HEX.test(bn.c1 || '') && HEX.test(bn.c2 || '')) ? bn.col : '',
      c1: HEX.test(bn.c1 || '') ? bn.c1 : '', c2: HEX.test(bn.c2 || '') ? bn.c2 : '', bg: IMG.test(bn.bg || '') ? bn.bg : '', dim: num(bn.dim, 0, 80, 55),
      pp: one(bn.pp, ['l', 'n'], 'l'), pf: one(bn.pf, ['raw', 'card', 'circle'], 'raw'), pz: num(bn.pz, 70, 140, 100),
      stk: one(bn.stk, ['pct', 'amt', 'new', 'none'], 'pct'), sks: one(bn.sks, ['circle', 'rect', 'tag', 'glass'], ''), skc: one(bn.skc, ['y', 'r', 'w', 'g'], ''), skw: String(bn.skw || '').slice(0, 12),
      hs: num(bn.hs, 80, 140, 100), was: bn.was !== false, cta: String(bn.cta || '').slice(0, 24), cs: one(bn.cs, ['s', 'm', 'l'], 'm'), cc: one(bn.cc, ['w', 'o', 'y', 'n'], ''),
      tm: bn.tm !== false, ts: one(bn.ts, ['box', 'line'], 'box'), anim: bn.anim !== false, mbg: bn.mbg !== false, mpr: bn.mpr !== false, mst: bn.mst !== false, msk: one(bn.msk, ['pop', 'jel'], 'pop'), msh: bn.msh == null ? st === 'p3' : !!bn.msh,
      shc: own(SHC, bn.shc) ? bn.shc : '', prc: hwOk(bn.prc) ? bn.prc : '', prs: !!bn.prs, lay: lay(bn.lay) };
  }
  /* tt: عنوان الإعلان بسطوره لكل منتج (خالد 2026-11-27: "عايز أكسر الكلام"). { <id>: 'سطر\nسطر' } لحد 3 سطور، وفاضي = اسم المنتج.
     ده كلام مش شكل، فبيظهر زي ما هو في البانر والإعلانات */
  function ttClean(v) { var o = {}, n = 0; if (!v || typeof v !== 'object') return o; for (var k in v) { if (n >= 60 || !PID.test(k)) continue; var t = String(v[k] == null ? '' : v[k]).replace(/\r/g, '').split('\n').map(function (x) { return x.trim().slice(0, 40); }).filter(Boolean).slice(0, 3).join('\n'); if (t) { o[k] = t; n++; } } return o; }
  /* tc: كلمة (أو أكتر) ملوّنة في العنوان لكل منتج (خالد 2026-12-03: "اقدر الون كلمه معينه"). { <id>: { <الكلمة>: y|g|r|b } } لحد 8 كلمات.
     بالكلمة نفسها مش برقمها، فلو العنوان اتعدّل اللون بيفضل على نفس الكلمة، والكلمة اللي اتشالت مالهاش أثر. ده كلام زي tt: واحد في كل الأماكن */
  /* 2026-12-05 (خالد: "الوان الكلام قليل"): 19 لون (y/g/r/b القديمة زي ما هي) + 10 تدرّجات (HG) + لون من عندك (#rrggbb). نفس الألوان للسعر (prc) */
  var HW = { y: '#ffd36b', g: '#7ef0b0', r: '#ff8fa3', b: '#8fd3ff', w: '#ffffff', o: '#ffb020', c: '#ff7a45', k: '#ff4d6d', m: '#e879f9', v: '#a78bfa', s: '#38bdf8', e: '#22c55e',
    l: '#d9f99d', a: '#cbd5e1', h: '#fde68a', p: '#fca5a5', t: '#99f6e4', i: '#c4b5fd', n: '#f9a8d4' };
  var HG = { g1: '#ffd36b,#ff7a45', g2: '#ff8fa3,#a78bfa', g3: '#8fd3ff,#7ef0b0', g4: '#f9a8d4,#fde68a', g5: '#38bdf8,#e879f9', g6: '#22c55e,#d9f99d', g7: '#ff4d6d,#ffd36b', g8: '#ffffff,#8fd3ff', g9: '#ff7a45,#ff4d6d,#a78bfa', g10: '#ffd36b,#7ef0b0,#38bdf8' };
  // لون اللمعة اللي بتعدّي ('' = الدهبي القديم)
  var SHC = { w: '#c5d0e0', b: '#8fd3ff', g: '#7ef0b0', r: '#ff8fa3', m: '#e879f9', o: '#ffb020' };
  function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function hwOk(v) { return typeof v === 'string' && (own(HW, v) || own(HG, v) || HEX.test(v)); }
  // CSS اللون: لون واحد = { c }، تدرّج = { g }
  function hwCss(v) { return own(HG, v) ? { g: 'linear-gradient(90deg,' + HG[v] + ')' } : { c: own(HW, v) ? HW[v] : HEX.test(v) ? v : '#ffffff' }; }
  function tcOne(src) { var w = {}, c = 0, x, t; if (!src || typeof src !== 'object') return null; for (x in src) { if (!own(src, x)) continue; t = String(x).trim(); if (c >= 8 || !t || t.length > 40 || /\s/.test(t) || !hwOk(src[x])) continue; w[t] = src[x]; c++; } return c ? w : null; }
  function tcClean(v) { var o = {}, n = 0, k, w; if (!v || typeof v !== 'object') return o; for (k in v) { if (!own(v, k) || n >= 60 || !PID.test(k)) continue; w = tcOne(v[k]); if (w) { o[k] = w; n++; } } return o; }
  function hwLine(s, m) { return String(s).split(/(\s+)/).map(function (p) { if (!(m && own(m, p))) return esc(p); var x = hwCss(m[p]); return x.g ? '<span class="pst-hw pst-hg" style="--hg:' + x.g + '">' + esc(p) + '</span>' : '<span class="pst-hw" style="--hw:' + x.c + '">' + esc(p) + '</span>'; }).join(''); }
  /* شكل كل منتج لوحده = اللي اتغيّر عن الشكل العام بس (خالد 2026-11-28: "صورة المنتج بتفضل تتحرك، عايز أثبّتها"):
     كان بيتحفظ نسخة كاملة من كل المفاتيح، فأي تعديل على "الكل" (زي الصورة ثابتة) مابيوصلش لأي منتج ليه شكل لوحده.
     دلوقتي بنحفظ الفرق بس، والنسخ الكاملة القديمة بتتحوّل لفرق لوحدها (نفس الشكل بالظبط). منتج مفيش فرق = مالوش شكل لوحده */
  // مقاسات منتج = مقاسات "الكل" لكل جهاز، إلا الأجهزة اللي ليها مقاسات لوحدها في ov
  function layMix(base, own) { var o = {}, b = lay(base), w = own && typeof own === 'object' ? own : {}; for (var i = 0; i < DEVS.length; i++) o[DEVS[i]] = Object.prototype.hasOwnProperty.call(w, DEVS[i]) ? w[DEVS[i]] : b[DEVS[i]]; return o; }
  function ovOf(src, base) {
    var ov = {}, n = 0; src = src && typeof src === 'object' ? src : {};
    for (var k in src) { if (n >= 30 || !PID.test(k) || !src[k] || typeof src[k] !== 'object') continue; var mix = {}, i, d = {}, any = false;
      for (i = 0; i < KEYS.length; i++) mix[KEYS[i]] = KEYS[i] in src[k] ? src[k][KEYS[i]] : base[KEYS[i]];
      mix.lay = layMix(base.lay, src[k].lay);
      var full = style(mix); for (i = 0; i < KEYS.length; i++) { var key = KEYS[i]; if (key === 'lay') continue; if (JSON.stringify(full[key]) !== JSON.stringify(base[key])) { d[key] = full[key]; any = true; } }
      /* المقاسات لكل جهاز لوحده (خالد 2026-12-03: "اقدر احدد مقاس للكمبيوتر والتليفون... متاثرش ع التانية"): كانت بتتحفظ كلها مع بعض،
         فتعديل الموبايل لمنتج كان بيقفل الكمبيوتر بتاعه كمان عن تعديلات "كل العروض". دلوقتي الجهاز اللي زي "الكل" مابيتحفظش (بيمشي وراه) */
      var dl = {}, nl = 0; for (i = 0; i < DEVS.length; i++) { var dv = DEVS[i]; if (JSON.stringify(full.lay[dv]) !== JSON.stringify(base.lay[dv])) { dl[dv] = full.lay[dv]; nl++; } }
      if (nl) { d.lay = dl; any = true; }
      if (d.col === 'custom' || (full.col === 'custom' && ('c1' in d || 'c2' in d))) { d.col = 'custom'; d.c1 = full.c1; d.c2 = full.c2; }   // اللون من عندك محتاج الاتنين
      if (any) { ov[k] = d; n++; } }
    return ov;
  }
  // تصميم مكان إعلان (جانبي / عريض): شكل + ov بتاعه، أو null = زي البانر
  function adOne(x) { if (!x || typeof x !== 'object') return null; var o = style(x); o.ov = ovOf(x.ov, o); return o; }
  /* hid: إعلانات اتحذفت من مكان واحد بس (خالد 2026-12-03: "احذف إعلان واحد بس من مكان معين"): { b: البانر الكبير، s: الإعلانين اللي جنبه، w: العريض }
     كل واحد قايمة: id المنتج، أو 'img:<صورة>' لإعلان صورة في البانر. العرض والخصم بيفضلوا زي ما هم، والمحذوف بيرجع بـ "↺ رجّعه" */
  var HID = /^(img:poster-[0-9a-f]{8}\.(webp|jpg|png)|[\w-]{1,40})$/;
  function hidClean(v) { var o = { b: [], s: [], w: [] }; if (!v || typeof v !== 'object') return o; ['b', 's', 'w'].forEach(function (k) { var l = Object.prototype.toString.call(v[k]) === '[object Array]' ? v[k] : []; l.forEach(function (x) { x = String(x); if (HID.test(x) && o[k].indexOf(x) < 0 && o[k].length < 60) o[k].push(x); }); }); return o; }
  function hidden(bn, place, key) { var h = bn && bn.hid && bn.hid[place]; return !!(h && h.indexOf(key) >= 0); }
  function clean(bn) {
    bn = bn && typeof bn === 'object' ? bn : {};
    var ps = (Object.prototype.toString.call(bn.ps) === '[object Array]' ? bn.ps : []).filter(function (x) { return x && IMG.test(x.im); }).slice(0, 5)
      .map(function (x) { var o = { im: x.im, imd: IMG.test(x.imd || '') ? x.imd : '', go: /^(p|c|g):[^\s<>"'&]{1,40}$/.test(x.go || '') ? x.go : '' }; if (IMG.test(x.ib || '')) o.ib = x.ib; if (IMG.test(x.ibd || '')) o.ibd = x.ibd; return o; });   // imd: صورة عريضة للكمبيوتر (اختياري). ib / ibd: أول فريم صغير ثابت (للموبايل / للكمبيوتر) للخلفية المتغبّشة لو الإعلان متحرك (2026-11-22)
    // pm: الصور مع عروض البانر (mix) أو لوحدها مكانها (only). st 'img' من النسخة الأولى (2.58.3) = لوحدها
    var out = style(bn), ov = ovOf(bn.ov, out);
    out.tt = ttClean(bn.tt); out.pm = bn.st === 'img' || bn.pm === 'only' ? 'only' : 'mix'; out.ps = ps; out.rot = [0, 3, 5, 8].indexOf(+bn.rot) >= 0 ? +bn.rot : 5; out.ov = ov;
    var ad = bn.ad && typeof bn.ad === 'object' ? bn.ad : {}; out.ad = { s: adOne(ad.s), w: adOne(ad.w) };
    out.hid = hidClean(bn.hid);
    out.tc = tcClean(bn.tc);
    return out;
  }
  // شكل عرض معيّن: لو ليه شكل لوحده (ov) بيتطبق، وإلا شكل كل العروض
  function forP(bn, id) { var b = clean(bn), o = id && b.ov[id]; if (!o) return b; var r = {}, k; for (k in b) r[k] = b[k]; for (k in o) r[k] = o[k]; r.lay = layMix(b.lay, o.lay); var st = style(r); for (k in st) r[k] = st[k]; return r; }
  // الشكل اللي الإعلان (mode: s جانبي / w عريض) بيترسم بيه: تصميمه لو ليه، وإلا البانر. العنوان بسطوره (tt) واحد لكل الأماكن
  function adBn(bn, mode) { var b = clean(bn), a = b.ad && b.ad[mode]; if (!a) return b; var r = {}, k; for (k in a) r[k] = a[k]; r.tt = b.tt; r.tc = b.tc; r.ps = []; r.ad = { s: null, w: null }; return r; }
  function forAd(bn, mode, id) { return forP(adBn(bn, mode), id); }
  function on(bn) { return clean(bn).st !== 'card'; }
  // البوسترات الصور: [{ im: اسم الصورة، go: 'p:<منتج>' | 'c:<قسم>' | 'g:<صفحة>' | '' (العروض) }]
  function imgs(bn) { return clean(bn).ps; }
  function goOf(x) { var k = x.go.slice(2); return /^p:/.test(x.go) ? '#/p/' + encodeURIComponent(k) : /^c:/.test(x.go) ? '#/c/' + encodeURIComponent(k) : /^g:/.test(x.go) && PAGES.indexOf(k) >= 0 ? '#/' + k : '#/c/_off'; }
  // الكلاس والألوان للزرار اللي بره (div / button)
  // base = لينك فولدر صور المحل (.../store/<slug>/i/): لو فيه صورة خلفية (bg) بتبقى ورا البوستر بدل الألوان
  function attrs(bn, shopAc, base) {
    var b = bn && bn.ov ? bn : clean(bn); b = style(b); if (b.st === 'card') return { cls: '', style: '' };
    var sa = forWhite(shopAc || '#1d4fb8'), c = b.col === 'shop' ? [dark(sa, 0.38), sa] : b.col === 'custom' ? [b.c1, b.c2] : PAL[b.col || DEF[b.st]];
    var bgi = b.bg && base ? ";--pimg:url('" + base + b.bg + "')" : '';
    var cls = ' pst pst-' + b.st + (b.anim ? '' : ' pst-still') + (b.mbg ? '' : ' no-mbg') + (b.mpr ? '' : ' no-mpr') + (b.mst ? (b.msk === 'jel' ? ' sk-jel' : '') : ' no-mst') + (b.msh ? ' sh-on' : ' sh-off')
      + (bgi ? ' pst-bgi' : '') + (b.pp === 'n' ? ' pp-n' : '') + (b.pf !== 'raw' ? ' pf-' + b.pf : '') + (b.cs !== 'm' ? ' cs-' + b.cs : '') + (b.cc ? ' cc-' + b.cc : '') + (b.ts === 'line' ? ' ts-line' : '');
    var pc = b.prc ? hwCss(b.prc) : null, xs = b.shc ? ';--shc:' + SHC[b.shc] + ';--shw:' + SHC[b.shc] : '';
    if (pc) { cls += pc.g ? ' pr-g' : ' pr-c'; xs += pc.g ? ';--prg:' + pc.g : ';--prc:' + pc.c; }
    if (b.prs) cls += ' pr-sh';
    return { cls: cls, style: '--pa:' + c[0] + ';--pb:' + c[1] + ';--hs:' + b.hs / 100 + ';--pz:' + b.pz / 100 + ';--pdim:' + b.dim / 100 + layVars(b.lay) + xs + bgi };
  }
  /* d = { name, pic (HTML جاهز: <img> أو إيموجي)، img (فيه صورة؟)، price (HTML)، was (HTML أو '')، pct، save (HTML: الفرق)، timer (HTML)، sub } */
  function html(bn, d) {
    var b = style(bn && bn.ov ? bn : clean(bn)), stk = '', sc = b.skc ? ' sc-' + b.skc : '';
    var tt = d.id && bn && bn.tt && Object.prototype.hasOwnProperty.call(bn.tt, d.id) ? ttClean({ x: bn.tt[d.id] }).x || '' : '';   // عنوان بسطوره (tt)
    var hw = d.id && bn && bn.tc && own(bn.tc, d.id) ? tcOne(bn.tc[d.id]) : null;   // كلمات ملوّنة (tc)
    // الستيكر: الكلمة صغيرة فوق والرقم كبير تحت. الشكل تلقائي (الخصم دايرة، وفّر مستطيل بكيرف، الكلمة بس شريطة) أو اللي المحل اختاره
    var shape = function (auto) { var s = b.sks || auto; return s === 'rect' ? ' amt' : s === 'tag' ? ' tag' : s === 'glass' ? ' gls' : ''; };   // glass: كبسولة شفافة (خالد 2026-11-27 من الإعلان الجانبي القديم)
    if (b.stk === 'pct' && d.pct > 0) stk = '<span class="pst-stk' + shape('circle') + sc + '"><span class="pst-stt"><small>' + esc(b.skw || 'خصم') + '</small><b dir="ltr">' + Math.round(d.pct) + '%</b></span></span>';
    else if (b.stk === 'amt' && d.save) stk = '<span class="pst-stk' + shape('rect') + sc + (String(d.save).replace(/<[^>]*>/g, '').trim().length > 5 ? ' lg' : '') + '"><span class="pst-stt"><small>' + esc(b.skw || 'وفّر') + '</small><b><bdi>' + d.save + '</bdi></b></span></span>';
    else if (b.stk === 'new') stk = '<span class="pst-stk one' + shape('tag') + sc + '"><span class="pst-stt"><b>' + esc(b.skw || 'جديد') + '</b></span></span>';
    var extra = b.st === 'p2' ? '<svg class="pst-burst" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 0 L58 30 L88 20 L70 45 L100 55 L70 62 L84 92 L55 74 L42 100 L38 70 L8 82 L28 58 L0 42 L30 36 L18 8 L44 26 Z"/></svg>'
      : b.st === 'p3' ? '<span class="pst-beam" aria-hidden="true"></span>'
      : b.st === 'p4' ? '<span class="pst-wave w1" aria-hidden="true"></span><span class="pst-wave w2" aria-hidden="true"></span>'
      : b.st === 'p5' ? '<span class="pst-bub" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>'
      : b.st === 'p6' ? '<span class="pst-ring" aria-hidden="true"></span><span class="pst-core" aria-hidden="true"></span>' : '';
    return '<span class="pst-bg" aria-hidden="true"></span>' + extra
      + '<span class="pst-copy"><small class="pst-sub">⚡ ' + esc(d.sub || 'عرض لفترة محدودة') + '</small>' + (tt ? '<b class="pst-h mt" style="--ln:' + tt.split('\n').length + '">' + tt.split('\n').map(function (l) { return hwLine(l, hw); }).join('<br>') + '</b>' : '<b class="pst-h">' + hwLine(d.name, hw) + '</b>')
      + '<span class="pst-pr"><strong>' + d.price + '</strong>' + (d.was && b.was ? '<s>' + d.was + '</s>' : '') + '</span>'
      + (d.timer && b.tm ? '<span class="pst-tm">' + d.timer + '</span>' : '')
      + '<span class="pst-cta">' + esc(b.cta || 'اطلب دلوقتي') + ' ←</span></span>'
      + (b.pp === 'n' ? '' : '<span class="pst-prod' + (d.img ? ' im' : '') + '">' + d.pic + '</span>') + stk;
  }
  // الكلام أطول من البانر (مقاسات كبيرة، أو خط المتجر Cairo أطول من خط الكاشير): الكلام كله بيصغر سوا (--fitk) لحد ما آخر حاجة
  // (الزرار) تبان جوه البانر، فمابيتقصش أبدًا. بيرجّع النسبة (1 = مااتصغرش). 2026-11-22
  function fit(el) {
    var cp = el && el.querySelector && el.querySelector('.pst-copy'); if (!cp || !cp.lastElementChild) return 1;
    el.style.setProperty('--fitk', '1'); var k = 1, last = cp.lastElementChild;
    for (var i = 0; i < 14; i++) {
      // بالمقاس اللي على الشاشة (getBoundingClientRect) للاتنين: offsetTop و clientHeight كانوا بيتأثروا بالـ zoom بشكل مختلف،
      // فالإعلان الجانبي في المتجر (جوه zoom) كان بيتصغّر أكتر من معاينة الكاشير (2026-11-27)
      var zr = cp.getBoundingClientRect(), lr = last.getBoundingClientRect(), need = lr.bottom - zr.top, have = zr.height, px = cp.offsetHeight ? have / cp.offsetHeight : 1;
      if (!have || need <= have + px) break;
      k = Math.max(0.55, k * Math.max(0.9, have / need) - 0.005); el.style.setProperty('--fitk', k.toFixed(3)); if (k <= 0.55) break;
    }
    keepIn(el);
    return k;
  }
  /* حاجة اتسحبت برّه البانر بترجع جواه (خالد 2026-12-03: "الاستيكر مش بيتحط"): الستيكر في "نقط ونجمة" مكانه من تحت وفي باقي الأشكال من فوق،
     فالستيكر اللي اتسحب لفوق على "نقط ونجمة" كان بيطلع برّه البانر لما المنتج ياخد شكل تاني. الستيكر لازم يبان كله، والباقي نصه على الأقل.
     بيتحسب من الأول كل مرة (من غير ما يتراكم)، وفي المتجر والكاشير بنفس الطريقة */
  function keepIn(el) {
    var P = el.getBoundingClientRect(); if (!P.width || !P.height) return;
    var px = el.offsetWidth ? P.width / el.offsetWidth : 1, L = el.querySelectorAll('.pst-stk, .pst-sub, .pst-h, .pst-pr, .pst-tm, .pst-cta, .pst-prod'), i;
    for (i = 0; i < L.length; i++) L[i].style.translate = '';
    for (i = 0; i < L.length; i++) {
      var e = L[i], r = e.getBoundingClientRect(), dx = 0, dy = 0; if (!r.width || !r.height) continue;
      if (/pst-stk/.test(e.className)) {   // كله جوه (والنطة بتكبّره شوية فبنسيب هامش)
        var t = Math.min(r.width, r.height) * 0.08;
        if (r.top < P.top - t) dy = P.top - r.top; else if (r.bottom > P.bottom + t) dy = P.bottom - r.bottom;
        if (r.left < P.left - t) dx = P.left - r.left; else if (r.right > P.right + t) dx = P.right - r.right;
      } else {   // نصه على الأقل جوه
        var cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2;
        if (cy < P.top) dy = P.top - cy; else if (cy > P.bottom) dy = P.bottom - cy;
        if (cx < P.left) dx = P.left - cx; else if (cx > P.right) dx = P.right - cx;
      }
      if (dx || dy) e.style.translate = 'calc(var(--lx) * var(--ux) + ' + (dx / px).toFixed(1) + 'px) calc(var(--ly) * var(--uy) + ' + (dy / px).toFixed(1) + 'px)';
    }
  }
  /* سعر المنتج والخصم والبيانات اللي البوستر بيترسم بيها، من منتج الكتالوج (p من catalog.json). نفس الدوال في المتجر ومعاينة الكاشير
     (خالد 2026-11-27: الإعلان في الكاشير كان بيبيّن 400 و"من المحل" وصورة سماعة، والمتجر 399 و"قطع غيار" و🛠، علشان الكاشير كان بيحسبها لوحده).
     off = { pr, from?, to? } شغال لو السعر موجب والوقت جوه المدة. was = السعر قبل الخصم من غير مدة */
  function offOn(p, now) { var o = p && p.off; if (!o || !(+o.pr > 0)) return false; now = now || Date.now(); return (!o.from || Date.parse(o.from) <= now) && (!o.to || Date.parse(o.to) >= now); }
  function eff(p) { var on = offOn(p), pr = on ? +p.off.pr : +p.pr || 0, was = on ? (+p.was || +p.pr) : +p.was || 0; return { pr: pr, was: was > pr ? was : 0, end: on && p.off.to ? p.off.to : '', pct: was > pr ? Math.round((1 - pr / was) * 100) : 0 }; }
  /* h = { money(n): HTML السعر بالعملة، fm(n): الرقم، pic(p): HTML الصورة أو الإيموجي، cd(end): HTML العداد، cat(id): القسم، dealT، ad: إعلان جانبي/عريض }
     الإعلان (ad): تحت الاسم القسم لو مفيش خصم، والبانر: الكلمة الصغيرة بتاعة العروض */
  function pdata(p, h) {
    var e = eff(p), c = (h.cat && h.cat(p.c)) || {};
    return { id: p.id, name: p.n, pic: h.pic(p), img: !!(p.img && p.img[0]), price: h.money(e.pr), was: e.was ? '<span class="num">' + h.fm(e.was) + '</span>' : '', pct: e.pct || 0,
      save: e.was && e.was > e.pr ? h.money(e.was - e.pr) : '', timer: e.end ? h.cd(e.end) : '', sub: h.ad ? (e.pct ? (h.dealT || '') : (c.n || 'من المحل')) : (h.dealT || '') };
  }
  W.RdPoster = { HW: HW, HG: HG, SHC: SHC, hwCss: hwCss, hwOk: hwOk, tcClean: tcClean, hidClean: hidClean, hidden: hidden, DESK: DESK, adBn: adBn, forAd: forAd, ttClean: ttClean, offOn: offOn, eff: eff, pdata: pdata, DEVS: DEVS, AD: AD, clean: clean, fit: fit, style: style, forP: forP, KEYS: KEYS, on: on, imgs: imgs, goOf: goOf, PAGES: PAGES, attrs: attrs, html: html, PAL: PAL, DEF: DEF, STYLES: STYLES, ELS: ELS, lay: lay };
})(window);
