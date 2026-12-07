/* تطبيق المندوب: الربط بالكاشير والسيرفر (خالد 2026-11-08).
   1) الكاشير (الإعدادات ← 🛒 المتجر ← المناديب ← 📱 موبايل المندوب) بيطلّع QR فيه "RDC1:<كود>" باسم المندوب. التطبيق بيبعته mobile-pair وياخد مفتاح + قناة.
   2) courier-get بالمفتاح = طلباته (الكاشير بيبعتها courier-put لما طلب يتغيّر)، والتحديث اللحظي على قناته (Realtime "changed")، وكل 5 دقايق احتياطي.
   3) الأزرار = طلب op-submit بنوع courier (السيرفر بيحط اسمه)، والرد من op-status. لو الكاشير فصله: بيرجع لشاشة الربط. */
(function () {
  const SB = 'https://sgqscttmkhmiqyjsuvio.supabase.co';
  const KEY = 'sb_publishable_y11CnpnNLb6qIx00LVUHJQ_BzzQNXim';   // مفتاح عام زي اللي في البرنامج، والجداول مقفولة عليه
  const GW = SB + '/functions/v1/gateway';
  const $ = s => document.querySelector(s);
  const store = { get: k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }, set: (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) {} } };
  async function gw(body) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 15000);
    try {
      const r = await fetch(GW, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ctl.signal });
      let j = null; try { j = await r.json(); } catch (e) {}
      return j || { error: 'تعذر الاتصال بالسيرفر' };
    } catch (e) { return { error: 'مفيش نت', net: true }; } finally { clearTimeout(t); }
  }
  /* ---------- البيانات ---------- */
  let loading = false, again = false, lastOk = 0;
  async function refresh() {
    const token = store.get('rdc_token'); if (!token) return;
    if (loading) { again = true; return; }
    loading = true; again = false;
    try {
      const r = await gw({ action: 'courier-get', mtoken: token });
      if (r.gone) { forget('المحل فصل الموبايل ده. اربطه تاني.'); return; }
      if (r.error) { Courier.setLive(false, r.net ? 'مفيش نت' : r.error); return; }
      if (r.chan && r.chan !== store.get('rdc_chan')) { store.set('rdc_chan', r.chan); rt.connect(); }
      lastOk = Date.now();
      Courier.setLive(true);
      const kind = r.kind === 'emp' ? 'emp' : 'courier'; store.set('rdc_kind', kind);
      const d = r.data ? { ...r.data, kind } : { v: 1, kind, name: r.name || '', orders: [], done: [], cash: 0, today: { done: 0, cash: 0 }, at: 0, empty: true };
      Courier.load(d); native(d.att);
      checkOps(); sendLoc();
    } finally { loading = false; if (again) setTimeout(refresh, 300); }
  }
  // الجزء اللي شغال في الخلفية (AttService.java): المفتاح، واي فاي المحل، ومواعيد الورديات علشان يسجّل لوحده
  function native(att) { try { const N = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.RdAtt; if (!N) return; N.config({ token: store.get('rdc_token'), on: !!(att && att.on && att.phone), wifi: (att && att.wifi) || [], wins: ((att && att.wins) || []).map(w => ({ start: w.start, end: w.end })) }); } catch (e) {} }
  function forget(msg) { rt.close(); native(null); try { const N = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.RdAtt; if (N) N.config({ token: '', on: false, wifi: [], wins: [] }); } catch (e) {} ['rdc_token', 'rdc_chan', 'rdc_pending', 'rdc_name', 'rdc_kind'].forEach(k => store.set(k, '')); Courier.reset(); showPair(msg); }
  /* ---------- Realtime (Phoenix websocket من غير مكتبات) ---------- */
  const rt = (() => {
    let ws = null, hb = null, ref = 0, retry = 0, reT = null, want = false;
    const send = (topic, event, payload) => { try { ws && ws.readyState === 1 && ws.send(JSON.stringify({ topic, event, payload, ref: String(++ref) })); } catch (e) {} };
    function connect() {
      const chan = store.get('rdc_chan'); close(); if (!chan) return;
      want = true;
      ws = new WebSocket(SB.replace('https', 'wss') + '/realtime/v1/websocket?apikey=' + encodeURIComponent(KEY) + '&vsn=1.0.0');
      ws.onopen = () => { retry = 0; send('realtime:' + chan, 'phx_join', { config: { broadcast: { self: false }, presence: { key: '' }, private: false } }); hb = setInterval(() => send('phoenix', 'heartbeat', {}), 25000); };
      ws.onmessage = ev => { let m; try { m = JSON.parse(ev.data); } catch (e) { return; } if (m.event === 'broadcast' && m.payload && m.payload.event === 'changed') { refresh(); if (navigator.vibrate) navigator.vibrate(40); } };
      ws.onclose = () => { clearInterval(hb); ws = null; if (want) reT = setTimeout(connect, Math.min(30000, 1000 * Math.pow(2, retry++))); };
      ws.onerror = () => { try { ws && ws.close(); } catch (e) {} };
    }
    function close() { want = false; clearTimeout(reT); clearInterval(hb); if (ws) { try { ws.onclose = null; ws.close(); } catch (e) {} ws = null; } }
    return { connect, close, live: () => !!ws && ws.readyState === 1 };
  })();
  /* ---------- الطلبات للكاشير ---------- */
  const PK = 'rdc_pending';
  const pend = () => { try { const a = JSON.parse(store.get(PK) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
  const pendSave = a => store.set(PK, a.length ? JSON.stringify(a.slice(-30)) : '');
  async function act(a, id, why) {
    const token = store.get('rdc_token'); if (!token) return { error: 'الموبايل مش مربوط' };
    const r = await gw({ action: 'op-submit', mtoken: token, op: { kind: 'courier', act: a, id: id || '', ...(why ? { why: String(why).slice(0, 120) } : {}) } });
    if (r.gone) { forget('المحل فصل الموبايل ده. اربطه تاني.'); return { error: r.error }; }
    if (r.error) return { error: r.net ? 'مفيش نت. جرّب تاني.' : r.error };
    pendSave(pend().concat([{ id: r.id, act: a, oid: id || '', at: Date.now() }]));
    fast(); return { ok: true };
  }
  // الحضور: in / back / out / break / leave (السيرفر بيحط الاسم والـ id والوقت)
  async function att(a, extra) {
    const token = store.get('rdc_token'); if (!token) return { error: 'الموبايل مش مربوط' };
    const r = await gw({ action: 'op-submit', mtoken: token, op: { kind: 'att', a, ...(extra || {}) } });
    if (r.gone) { forget('المحل فصل الموبايل ده. اربطه تاني.'); return { error: r.error }; }
    if (r.error) return { error: r.net ? 'مفيش نت. جرّب تاني.' : r.error };
    pendSave(pend().concat([{ id: r.id, kind: 'att', a, at: Date.now() }]));
    fast(); return { ok: true };
  }
  let checking = false, fastT = null, fastN = 0;
  async function checkOps() {
    const token = store.get('rdc_token'), P = pend(); if (!token || !P.length || checking) return;
    checking = true;
    try {
      const r = await gw({ action: 'op-status', mtoken: token, ids: P.map(p => p.id) }); if (!r.ok) return;
      let all = pend(), changed = false;
      for (const x of r.list || []) {
        const p = all.find(q => q.id === x.id); if (!p || x.status === 'pending') continue;
        changed = true; all = all.filter(q => q.id !== x.id);
        const err = x.status === 'done' ? null : ((x.result && x.result.error) || 'المحل رفض');
        if (p.kind === 'att') Courier.attDone(p, err, x.result || {}); else Courier.done(p, err);
      }
      // الطلب اللي عدّى عليه 3 أيام والكاشير ماردّش: بيتشال
      all = all.filter(p => Date.now() - p.at < 3 * 864e5);
      pendSave(all); if (changed) refresh();
    } finally { checking = false; }
  }
  // بعد زرار: بنسأل كل 3 ثواني لحد ما الكاشير يرد (أو دقيقة)، وبعدها مع الإشارة العادية
  function fast() { clearTimeout(fastT); fastN = 0; const tick = () => { if (!pend().length || ++fastN > 26) return; checkOps(); fastT = setTimeout(tick, fastN < 8 ? 1200 : 3000); }; fastT = setTimeout(tick, 700); }   // أول 10 ثواني كل 1.2 ثانية (الكاشير غالبًا بيرد في ثانيتين)
  /* ---------- شاشة الربط ---------- */
  let stream = null, scanning = false;
  function showPair(msg) { $('#pair').hidden = false; $('#pair-err').textContent = msg || ''; $('#pair-code').value = ''; const bk = $('#pair-back'); if (bk) bk.hidden = !store.get('rdc_token'); }
  // اربط بكود تاني (خالد 2026-12-07: الموظف اتربط كموظف ومحتاج يتربط كمندوب): شاشة الربط فوق الحالي، والربط القديم بيفضل لحد ما الجديد ينجح. "رجوع" بيقفلها
  function relink() { store.set('rdc_token_prev', store.get('rdc_token') ? '1' : ''); showPair(''); }
  async function pair(code) {
    code = String(code || '').toUpperCase().replace(/^RDC1:/, '').replace(/[^A-Z0-9]/g, '');
    if (code.length < 6) { $('#pair-err').textContent = 'الكود ناقص'; return; }
    stopScan(); $('#pair-go').disabled = true; $('#pair-err').textContent = '';
    try {
      const r = await gw({ action: 'mobile-pair', code, want: 'staff' });   // مندوب أو موظف
      if (r.error) { $('#pair-err').textContent = r.error; return; }
      if (r.kind !== 'courier' && r.kind !== 'emp') { $('#pair-err').textContent = 'ده كود موبايل صاحب المحل أو المراقب. اطلب كود الموظف من الكاشير.'; return; }
      store.set('rdc_kind', r.kind);
      store.set('rdc_token', r.token); store.set('rdc_chan', r.chan || ''); store.set('rdc_name', r.name || '');
      const was = !!store.get('rdc_token_prev'); store.set('rdc_token_prev', '');
      $('#pair').hidden = true; rt.close(); Courier.skeleton(r.name); rt.connect(); refresh();
      if (was && Courier.toast) Courier.toast('✓ اتربطت. خلّي صاحب المحل يفصل الربط القديم من الكاشير لو لسه ظاهر.');
    } finally { $('#pair-go').disabled = false; }
  }
  async function startScan() {
    const v = $('#pair-video');
    try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false }); }
    catch (e) { $('#pair-err').textContent = 'محتاجين إذن الكاميرا علشان نقرا الكود. أو اكتب الكود بإيدك.'; return; }
    v.srcObject = stream; v.hidden = false; await v.play().catch(() => {});
    $('#pair-scan').hidden = true; scanning = true;
    const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
    const loop = () => {
      if (!scanning) return;
      if (v.videoWidth) {
        const w = 480, h = Math.round(v.videoHeight / v.videoWidth * w); cv.width = w; cv.height = h; cx.drawImage(v, 0, 0, w, h);
        const res = window.jsQR && jsQR(cx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' });
        if (res && /^RD[A-Z]1:/.test(res.data)) {
          if (!/^RDC1:/.test(res.data)) { $('#pair-err').textContent = 'ده مش كود الموظف. اطلبه من الكاشير (الحضور ← ⚙ ← 📱 اربط موبايله).'; }
          else { if (navigator.vibrate) navigator.vibrate(60); return pair(res.data); }
        }
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  function stopScan() { scanning = false; if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; } const v = $('#pair-video'); if (v) { v.hidden = true; v.srcObject = null; } const b = $('#pair-scan'); if (b) b.hidden = false; }
  /* ---------- مكانه للعميل (الموتوسيكل بيقرب، خالد 2026-12-04، الموك أب اتوافق عليه) ----------
     بس وهو معاه طلب "في الطريق" والتطبيق مفتوح قدامه، مرة كل 30 ثانية. السيرفر بيحطه على طلباته اللي معاه بس، والعميل بيشوفه لحد ما يستلم.
     من غير موقع (مقفول / من غير إذن / موقع مزيّف) مابيبعتش حاجة، وصفحة العميل بتقول "مع المندوب، في الطريق" من غير خريطة. */
  let locAt = 0, locBusy = false;
  /* الإذن (خالد 2026-12-04: "يطلبه مرة واحدة أول طلب، ولو رفض يبقى في الإعدادات متاح يفعّلها"):
     أول مرة يبقى معاه طلب في السكة والموقع مش مسموح = نافذة بتشرح وزرار "تمام" بيطلب الإذن، مرة واحدة بس (rdc_locask).
     بعدها من ⚙ (app.js locSheet). rdc_loc = 'off' لو هو قفله بنفسه من الإعدادات */
  const NAT = () => (window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.RdAtt) || null;
  async function locState() {
    if (store.get('rdc_loc') === 'off') return { off: true };
    const N = NAT(); if (!N) return { ok: true, web: true };   // المتصفح: الطلب نفسه بيسأل
    try { const s = await N.status(); return { ok: !!(s.fine && s.locOn), fine: !!s.fine, locOn: !!s.locOn }; } catch (e) { return { ok: false }; }
  }
  // "فعّل": الإذن (ولو اترفض قبل كده = صفحة إذونات التطبيق، لأن أندرويد مابيسألش تاني)، وبعده GPS لو مقفول
  async function enableLoc(first) {
    store.set('rdc_loc', '');
    const N = NAT(); if (!N) { try { if (window.Att && Att.locate) await Att.locate(); } catch (e) {} return locState(); }
    let s = await locState();
    if (!s.fine) {
      if (!first && store.get('rdc_locden')) { try { await N.ask({ which: 'app' }); } catch (e) {} return { app: true }; }
      try { await N.ask({ which: 'fine' }); } catch (e) {}
      for (let i = 0; i < 40 && !s.fine; i++) { await new Promise(r => setTimeout(r, 500)); s = await locState(); if (s.off) return s; }
      if (!s.fine) { store.set('rdc_locden', '1'); return s; }
      store.set('rdc_locden', '');
    }
    if (!s.locOn) { try { await N.ask({ which: 'loc' }); } catch (e) {} }
    locAt = 0; setTimeout(sendLoc, 1500);
    return locState();
  }
  const hasOut = () => { const D = window.Courier && Courier.data(); return store.get('rdc_kind') !== 'emp' && !!D && Array.isArray(D.orders) && D.orders.some(o => o && o.st === 'out'); };
  async function sendLoc() {
    const token = store.get('rdc_token');
    if (locBusy || !token || document.visibilityState !== 'visible' || !hasOut() || Date.now() - locAt < 28000) return;
    locBusy = true; locAt = Date.now();
    try {
      const st = await locState(); if (st.off) return;
      if (!st.ok) { if (!store.get('rdc_locask')) { store.set('rdc_locask', '1'); if (window.Courier && Courier.askLoc) Courier.askLoc(); } return; }
      store.set('rdc_locask', '1');
      const h = window.Att && Att.locate ? await Att.locate() : {};
      if (!h || h.lat == null || h.lng == null || h.mock || !hasOut()) return;
      const r = await gw({ action: 'courier-loc', mtoken: token, lat: +(+h.lat).toFixed(6), lng: +(+h.lng).toFixed(6), acc: Math.round(+h.acc || 0) });
      if (r.gone) forget('المحل فصل الموبايل ده. اربطه تاني.');
    } finally { locBusy = false; }
  }
  /* ---------- التحديث (courier.json على نفس الـ release) ---------- */
  const newer = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) > (y[i] || 0)) return true; if ((x[i] || 0) < (y[i] || 0)) return false; } return false; };
  async function checkUpdate() {
    try {
      const H = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.CapacitorHttp; if (!H) return;
      const r = await H.get({ url: 'https://github.com/khalid374374/repair-desk/releases/download/repair-desk/courier.json?t=' + Date.now() });
      const j = typeof r.data === 'string' ? JSON.parse(r.data) : r.data;
      if (j && j.version && newer(j.version, window.APP_VER || '0')) Courier.showUpdate(j);
    } catch (e) {}
  }
  /* ---------- البداية ---------- */
  function boot() {
    $('#pair-scan').onclick = startScan;
    $('#pair-go').onclick = () => pair($('#pair-code').value);
    { const bk = $('#pair-back'); if (bk) bk.onclick = () => { stopScan(); store.set('rdc_token_prev', ''); if (store.get('rdc_token')) $('#pair').hidden = true; }; }
    $('#pair-code').onkeydown = e => { if (e.key === 'Enter') pair($('#pair-code').value); };
    if (/demo/.test(location.hash + location.search)) return;   // نسخة الشكل (demo.js)
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && store.get('rdc_token')) { refresh(); if (!rt.live()) rt.connect(); checkUpdate(); } });   // refresh بيبعت المكان بعد ما يحمّل
    setInterval(() => { if (document.visibilityState === 'visible' && store.get('rdc_token') && (!rt.live() || Date.now() - lastOk > 330000)) refresh(); }, 60000);   // الدقيقة عند سقوط القناة، واحتياطي كل 5.5 دقيقة لو القناة ساكتة
    setTimeout(checkUpdate, 3000);
    setInterval(sendLoc, 30000);   // بيبعت بس لو فيه طلب معاه والتطبيق قدامه (sendLoc)
    if (!store.get('rdc_token')) { showPair(); return; }
    Courier.skeleton(store.get('rdc_name')); rt.connect(); refresh(); if (pend().length) fast();
  }
  window.CourierLink = { relink, act, att, refresh, sendLoc, locState, enableLoc, forget: () => forget(''), pending: pend, _pair: pair };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
