/* إحصائيات زيارات المتجر (خالد 2026-12-04، "📊 الزيارات"): الأيام اللي جاية من السيرفر (store-stats) ← الأرقام اللي الشاشة بتعرضها.
   من غير Electron علشان تتجرّب بـ node (tests/storestats.test.mjs). الأرقام كلها من السيرفر، ماعدا "مستنيين يرجع" من طلبات "بلّغني لما يتوفر"
   نفس الملف بالظبط في mobile/owner/www/storestats.js (موبايل الصاحب، window.StoreStats)؛ الاختبار بيتأكد إنهم زي بعض. عدّل هنا وانسخه */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.StoreStats = make(); })(typeof self !== 'undefined' ? self : this, function () {
  const DAY = 864e5;
  const RANGES = { today: 1, '7': 7, '30': 30 };
  const SRC = ['wa', 'fb', 'ig', 'g', 'qr', 'app', 'sh', 'dir', 'oth'];
  const n0 = v => (Number.isFinite(+v) && +v > 0 ? +v : 0);
  // 'YYYY-MM-DD' + أيام (بالـ UTC علشان التوقيت الصيفي مايلعبش في الحساب)
  function addDays(day, k) { const t = Date.parse(day + 'T00:00:00Z') + k * DAY; return new Date(t).toISOString().slice(0, 10); }
  function localDay(t = Date.now()) { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

  function sum(rows) {
    const k = { v: 0, pv: 0, cart: 0, ord: 0, fav: 0 }, p = {}, q = {}, src = {};
    for (const { d } of rows) {
      if (!d || typeof d !== 'object') continue;
      for (const x of Object.keys(k)) k[x] += n0(d[x]);
      for (const [s, c] of Object.entries(d.src || {})) if (SRC.includes(s)) src[s] = (src[s] || 0) + n0(c);
      for (const [id, x] of Object.entries(d.p || {})) { const y = p[id] = p[id] || { v: 0, f: 0, c: 0, o: 0 }; for (const f of ['v', 'f', 'c', 'o']) y[f] += n0(x && x[f]); }
      for (const [s, c] of Object.entries(d.q || {})) q[s] = (q[s] || 0) + n0(c);
    }
    return { k, p, q, src };
  }

  /* days: [{ day, d }] من السيرفر. o: { range, today, prods: { id: { n, out } }, wishes: [{ pid }] }
     الفترة = آخر N يوم لحد النهارده، واللي قبلها = الـN يوم اللي قبلهم (للمقارنة) */
  function summarize(days, o = {}) {
    const N = RANGES[o.range] || 7, today = o.today || localDay();
    const from = addDays(today, -(N - 1)), pFrom = addDays(today, -(2 * N - 1));
    const list = (Array.isArray(days) ? days : []).filter(r => r && /^\d{4}-\d{2}-\d{2}$/.test(String(r.day)));
    const cur = sum(list.filter(r => r.day >= from && r.day <= today));
    const prev = sum(list.filter(r => r.day >= pFrom && r.day < from)).k;
    const name = id => (o.prods && o.prods[id] && o.prods[id].n) || '';
    const out = id => !!(o.prods && o.prods[id] && o.prods[id].out);
    const pct = (a, b) => (b > 0 ? Math.min(100, Math.round(a / b * 100)) : 0);
    // الرسم: آخر 30 يوم دايمًا (الأيام الفاضية = 0)
    const byDay = {}; for (const r of list) byDay[r.day] = n0(r.d && r.d.v);
    const chart = []; for (let i = 29; i >= 0; i--) { const day = addDays(today, -i); chart.push({ day, v: byDay[day] || 0 }); }
    const P = Object.entries(cur.p).map(([id, x]) => ({ id, n: name(id), gone: !name(id), out: out(id), ...x }));
    const top = (f, filt) => P.filter(x => x[f] > 0 && (!filt || filt(x))).sort((a, b) => b[f] - a[f] || a.n.localeCompare(b.n)).slice(0, 6);
    const cartLeft = P.map(x => ({ ...x, left: Math.max(0, x.c - x.o) })).filter(x => x.left > 0).sort((a, b) => b.left - a.left).slice(0, 6);
    const wait = {}; for (const w of o.wishes || []) { const id = String(w && w.pid || ''); if (id) wait[id] = (wait[id] || 0) + 1; }
    const waitL = Object.entries(wait).map(([id, c]) => ({ id, n: name(id) || (o.wishNames && o.wishNames[id]) || '', out: out(id), cnt: c })).sort((a, b) => b.cnt - a.cnt).slice(0, 6);
    const srcTot = Object.values(cur.src).reduce((a, b) => a + b, 0);
    const src = SRC.filter(s => cur.src[s]).map(s => ({ k: s, n: cur.src[s], pct: pct(cur.src[s], srcTot) })).sort((a, b) => b.n - a.n);
    const miss = Object.entries(cur.q).map(([q, c]) => ({ q, n: c })).sort((a, b) => b.n - a.n || a.q.localeCompare(b.q)).slice(0, 12);
    const best = chart.slice(-N).reduce((a, x) => (x.v > a.v ? x : a), { v: 0, day: '' });
    return {
      ok: true, range: o.range in RANGES ? o.range : '7', days: N, k: cur.k, prev,
      funnel: { v: cur.k.v ? 100 : 0, pv: pct(cur.k.pv, cur.k.v), cart: pct(cur.k.cart, cur.k.v), ord: pct(cur.k.ord, cur.k.v) },
      chart, best: best.v ? best.day : '', top: { view: top('v'), fav: top('f') }, cartLeft, wait: waitL, miss, src, empty: !list.some(r => n0(r.d && r.d.v) || n0(r.d && r.d.pv)),
    };
  }

  return { summarize, addDays, localDay, RANGES, SRC };
});
