/* متجر المحل: الصفحة تفتح بسرعة ومن غير نت (ملفات الصفحة + آخر كتالوج + الصور اللي اتشافت).
   الطلبات والتتبّع (gateway) مابتتخزنش أبدًا. غيّر V مع كل تعديل في ملفات الصفحة. */
var V = 'rds-72', SHELL = ['./', './index.html', './store.css', './store.js', './poster.css', './poster.js', './theme.css', './theme.js'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(V).then(function (c) { return c.addAll(SHELL).then(function () { return c.add('../404.html').catch(function () {}); }); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== V && k.indexOf('rds-') === 0; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.pathname.indexOf('/functions/') >= 0) return;
  // الصور: من التخزين الأول (بتتغيّر باسم جديد)
  if (u.pathname.indexOf('/storage/v1/object/public/store/') >= 0 && /\/i\//.test(u.pathname)) {
    e.respondWith(caches.open(V + '-img').then(function (c) { return c.match(e.request).then(function (hit) { return hit || fetch(e.request).then(function (r) { if (r.ok) c.put(e.request, r.clone()); return r; }); }); }));
    return;
  }
  // اللينك اللي بالمسار …/s/<slug>/ (خالد 2026-12-05): الصفحة هي 404.html، بنرجّعها 200 علشان التطبيق المتثبّت يفتح عادي
  if (e.request.mode === 'navigate' && u.origin === self.location.origin && /\/s\/[a-z0-9-]{1,40}\/?$/i.test(u.pathname)) {
    var p4 = new URL('../404.html', self.location.href).href;
    e.respondWith(fetch(p4, { cache: 'no-cache' }).then(function (r) { return r.text().then(function (t) { if (!/data-p404/.test(t)) throw 0; caches.open(V).then(function (c) { c.put(p4, new Response(t, { headers: { 'content-type': 'text/html; charset=utf-8' } })); }); return new Response(t, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } }); }); })
      .catch(function () { return caches.match(p4).then(function (h) { return h ? h.text().then(function (t) { return new Response(t, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } }); }) : fetch(e.request); }); }));
    return;
  }
  // ملفات الصفحة (خالد 2026-12-05: "المتصفح يحفظ بدل ما يسترجع كل مرة"): من المتخزن على طول، وفي نفس الوقت بنجيب الجديد من النت ونخزنه للمرة الجاية.
  // تعديل جديد بيوصل من الفتحة اللي بعدها (V الجديد بيتخزن كله مرة واحدة، فمفيش خلط بين ملفات نسختين).
  if (u.origin === self.location.origin) e.respondWith(caches.open(V).then(function (c) { return c.match(e.request, { ignoreSearch: true }).then(function (hit) {
    var net = fetch(e.request).then(function (r) { if (r.ok && r.type === 'basic') c.put(e.request, r.clone()); return r; });
    if (hit) { e.waitUntil(net.catch(function () {})); return hit; }
    return net.catch(function () { return caches.match(e.request, { ignoreSearch: true }).then(function (h) { return h || caches.match('./index.html'); }); }); }); }));
});
