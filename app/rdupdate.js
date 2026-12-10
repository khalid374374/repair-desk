/* التحديث من جوه التطبيق (خالد 2026-12-10، الشكل اللي وافق عليه: test/update-mockups.html).
   الزرار البرتقالي "⬆ تحديث" ← شيت: نسخة جديدة / إذن مرة واحدة / النسبة / اترفض. التأكد كله في الجافا (RdUpdate.java + UpdCheck.java):
   الإمضاء والحجم والبصمة والشهادة، ولو حاجة غلط الملف بيتمسح والسبب بيرجع هنا. مفيش زرار متصفح (علشان مايعدّيش الحماية).
   ملف التحديث القديم (من غير sig) أو تطبيق من غير RdUpdate = الطريقة القديمة (المتصفح).
   نفس الملف بالظبط في التلات تطبيقات (tests/mobile-update.test.mjs بيتأكد). */
(function () {
  const P = () => window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.RdUpdate;
  const MB = n => (Number(n) / 1048576).toFixed(1);
  let cur = null, btn = null, sheet = null, pending = false, running = false, lsn = null;

  const css = `.rdu-bg{position:fixed;inset:0;background:#0008;z-index:50;opacity:0;transition:opacity .25s}.rdu-bg.on{opacity:1}
.rdu{position:fixed;z-index:51;left:12px;right:12px;bottom:calc(env(safe-area-inset-bottom) + 12px);background:var(--card,#141d33);color:var(--tx,#e7ecf7);border:1px solid var(--line,#22304f);border-radius:22px;padding:16px;direction:rtl;text-align:right;font-family:inherit;transform:translateY(16px);opacity:0;transition:transform .3s cubic-bezier(.2,.8,.2,1),opacity .25s}
.rdu.on{transform:none;opacity:1}.rdu h3{margin:0 0 6px;font-size:17px}.rdu p{margin:0 0 10px;font-size:13.5px;color:var(--mut,#8d9bbb);line-height:1.7;white-space:pre-line}
.rdu .rdu-x{position:absolute;top:12px;left:12px;width:32px;height:32px;border-radius:50%;background:var(--line,#22304f);border:0;color:var(--tx,#e7ecf7);font-size:14px}
.rdu .rdu-lbl{font-size:12px;color:var(--mut,#8d9bbb);margin:12px 0 4px}.rdu ol{margin:0 0 6px;padding-inline-start:18px;font-size:13.5px;line-height:1.9}
.rdu .rdu-bar{height:10px;border-radius:99px;background:var(--line,#22304f);overflow:hidden;margin:8px 0 6px}.rdu .rdu-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,var(--g1,#4f8ff7),var(--g2,#2563eb));border-radius:99px;transition:width .2s}
.rdu .rdu-meta+p{margin-top:10px}.rdu .rdu-meta{display:flex;justify-content:space-between;font-size:12px;color:var(--mut,#8d9bbb)}
.rdu .rdu-b{display:block;width:100%;padding:12px;border-radius:14px;border:0;font:inherit;font-weight:800;font-size:14.5px;margin-top:8px}
.rdu .rdu-pri{background:linear-gradient(180deg,var(--g1,#4f8ff7),var(--g2,#2563eb));color:#fff}.rdu .rdu-sec{background:var(--line,#22304f);color:var(--tx,#e7ecf7)}
.rdu .rdu-bad{color:#fca5a5;background:#ef44441a;border:1px solid #ef444455;border-radius:12px;padding:8px 10px;font-size:13px;margin-bottom:8px}
.upd.rdu-run{position:relative;overflow:hidden;background:#f59e0b33}.upd.rdu-run i{position:absolute;inset:0 0 0 auto;width:var(--p,0%);background:linear-gradient(180deg,#f59e0b,#d97706);transition:width .2s}.upd.rdu-run span{position:relative}
@media (prefers-reduced-motion:reduce){.rdu,.rdu-bg,.rdu .rdu-bar i,.upd.rdu-run i{transition:none}}`;
  function style() { if (document.getElementById('rdu-css')) return; const s = document.createElement('style'); s.id = 'rdu-css'; s.textContent = css; document.head.appendChild(s); }

  function close() {
    if (!sheet) return; const s = sheet; sheet = null;
    s.bg.classList.remove('on'); s.el.classList.remove('on'); setTimeout(() => { s.bg.remove(); s.el.remove(); }, 300);
  }
  // h = عناصر جاهزة (من غير innerHTML لأي نص جاي من برّه)
  function open(kind, parts, x) {
    style(); if (sheet) { sheet.bg.remove(); sheet.el.remove(); sheet = null; }
    const bg = document.createElement('div'); bg.className = 'rdu-bg';
    const el = document.createElement('div'); el.className = 'rdu'; el.dataset.k = kind; el.setAttribute('role', 'dialog');
    if (x !== false) { const b = document.createElement('button'); b.type = 'button'; b.className = 'rdu-x'; b.textContent = '✕'; b.onclick = close; el.appendChild(b); }
    parts.forEach(p => el.appendChild(p));
    bg.onclick = close;
    document.body.append(bg, el); sheet = { bg, el };
    requestAnimationFrame(() => { bg.classList.add('on'); el.classList.add('on'); });
    return el;
  }
  const E = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const B = (cls, text, fn) => { const b = E('button', 'rdu-b ' + cls, text); b.type = 'button'; b.onclick = fn; return b; };

  function pill(pct) {
    if (!btn) return;
    if (pct == null) { btn.classList.remove('rdu-run'); btn.textContent = btn.dataset.t || '⬆ تحديث'; return; }
    if (!btn.classList.contains('rdu-run')) { btn.classList.add('rdu-run'); btn.textContent = ''; btn.append(E('i'), E('span')); }
    btn.style.setProperty('--p', pct + '%'); btn.querySelector('span').textContent = '⬇ ' + pct + '%';
  }

  function first() {
    const j = cur;
    open('new', [E('h3', '', '⬆ نسخة جديدة ' + j.version), ...(j.notes ? [E('p', '', j.notes)] : []),
      E('div', 'rdu-lbl', 'الحجم ' + MB(j.size) + ' ميجا • هينزل جوه التطبيق'),
      B('rdu-pri', '⬇ نزّل وثبّت', go), B('rdu-sec', 'بعدين', close)]);
  }
  function perm() {
    const ol = E('ol'); ['دوس «افتح الإعدادات»', 'شغّل «السماح من هذا المصدر»', 'ارجع هنا، والتنزيل هيبدأ لوحده'].forEach(t => ol.appendChild(E('li', '', t)));
    open('perm', [E('h3', '', '🔐 محتاجين إذن مرة واحدة'), E('p', '', 'علشان التطبيق يحدّث نفسه من غير المتصفح، أندرويد لازم تسمحله مرة واحدة بس:'), ol,
      B('rdu-pri', '⚙ افتح الإعدادات', async () => { pending = true; try { await P().allow(); } catch (e) {} }), B('rdu-sec', 'بعدين', () => { pending = false; close(); })]);
  }
  let lastPct = 0, lastGot = 0;
  function prog() {
    const bar = E('div', 'rdu-bar'); bar.appendChild(E('i'));
    const meta = E('div', 'rdu-meta'); meta.append(E('span', 'rdu-got'), E('span', 'rdu-pct'));
    open('prog', [E('h3', '', '⬇ بينزّل ' + cur.version), bar, meta, E('p', '', 'ممكن تقفل الشيت وتكمّل شغلك؛ النسبة هتفضل في الزرار فوق.'), B('rdu-sec', 'إخفاء', close)], false);
    paint();
  }
  function paint(ok) {
    if (!sheet || sheet.el.dataset.k !== 'prog') return; const el = sheet.el;
    el.querySelector('.rdu-bar i').style.width = lastPct + '%';
    el.querySelector('.rdu-pct').textContent = lastPct + '%';
    el.querySelector('.rdu-got').textContent = ok ? '✓ اتأكدنا من الملف' : MB(lastGot) + ' من ' + MB(cur.size) + ' ميجا';
  }
  const WHY = { net: 'النت قطع في النص', 'الإمضاء غلط': 'إمضاء ملف التحديث غلط' };
  function fail(why) {
    const file = /^الملف/.test(why);
    open('bad', [E('h3', '', '⚠ التحديث اترفض'),
      E('div', 'rdu-bad', file ? 'الملف اللي نزل مش مطابق للنسخة الأصلية (' + why.replace(/^.*\(|\).*$/g, '') + ')، فاتمسح ومااتثبتش.' : (WHY[why] || why) + '، فالتحديث مااتثبتش.'),
      E('p', '', 'ده حماية: ممكن النت قطع في النص. جرّب تاني بعد شوية، ولو اتكررت كلّم الدعم.'),
      B('rdu-pri', '↻ جرّب تاني', go), B('rdu-sec', 'قفل', close)]);
  }

  async function go() {
    const p = P(); if (!p || !cur) return;
    if (running) return prog();
    let inf = {}; try { inf = await p.info(); } catch (e) {}
    if (!inf.canInstall) return perm();
    pending = false; running = true; lastPct = 0; lastGot = 0; prog(); pill(0);
    try {
      if (!lsn) lsn = await p.addListener('progress', e => { lastPct = Math.max(0, Math.min(100, Number(e.pct) || 0)); lastGot = Number(e.got) || lastGot; pill(lastPct); paint(!!e.ok); });
      await p.install({ url: cur.url, pkg: cur.pkg, version: cur.version, code: String(cur.code), size: String(cur.size), sha256: cur.sha256, sig: cur.sig });
      running = false; pill(null); setTimeout(close, 600);   // شاشة التثبيت بتاعة أندرويد فتحت
    } catch (e) {
      running = false; pill(null);
      const m = String((e && (e.message || e.errorMessage)) || 'net');
      if (m === 'perm') return perm();
      if (m === 'busy') { running = true; return prog(); }
      fail(m);
    }
  }
  // رجع من الإعدادات بعد ما سمح = التنزيل يبدأ لوحده
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState !== 'visible' || !pending || !P()) return;
    try { const inf = await P().info(); if (inf.canInstall) { pending = false; go(); } } catch (e) {}
  });

  // j = ملف التحديث (owner.json ...)، b = الزرار البرتقالي، legacy = الطريقة القديمة (المتصفح)
  window.RdUpd = {
    ok: j => !!(P() && j && j.sig && j.sha256 && j.size && j.code && j.pkg),
    offer(j, b, legacy) {
      if (!window.RdUpd.ok(j)) return legacy && legacy();
      cur = j; btn = b; if (b && !b.dataset.t) b.dataset.t = b.textContent;
      if (running) return prog();
      first();
    },
    _state: () => ({ running, pending, kind: sheet && sheet.el.dataset.k }),
  };
})();
