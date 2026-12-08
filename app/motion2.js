/* حركات بإحساس التطبيقات الحديثة (خالد 2026-11-20، أفكار من تطبيق "وصلة": الفكرة بس، مش كودهم):
   1) موجة من مكان اللمسة على الزراير والكروت: طبقة fixed فوق العنصر بنفس استدارته، فمابتغيّرش مكان ولا شكل أي حاجة.
   2) حركة "سوستة" (window.RdSpring) للنوافذ ودخول الصفحات: linear() لو المتصفح بيفهمه، وإلا الحركة القديمة زي ما هي.
   3) القايمة بتتمط شوية لما توصل لأولها أو آخرها وانت بتسحب، وترجع بسوستة (أندرويد بس؛ الآيفون عنده الحركة دي لوحده).
   كله بيقف مع "وقّف الحركة" (body.still) وreduced-motion. */
(function () {
  const still = () => document.body.classList.contains('still') || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  // سوستة خفيفة (بتعدّي شوية وترجع)، متولّدة من معادلة spring وبتتكتب كنقط linear()
  const springPts = (() => { const k = 170, c = 18, pts = []; let x = 0, v = 0; for (let i = 0; i <= 60; i++) { pts.push(+x.toFixed(4)); for (let j = 0; j < 10; j++) { const a = -k * (x - 1) - c * v; v += a * 0.0015; x += v * 0.0015; } } pts[pts.length - 1] = 1; return pts; })();
  const ok = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('transition-timing-function', 'linear(0, 1)');
  window.RdSpring = ok ? 'linear(' + springPts.join(', ') + ')' : '';

  /* ---------- 1) الموجة ---------- */
  const SEL = 'button, .card[data-tk], [data-tk], .act, .sh-sec, .rowbtn, .chip, a.btn, .tile';
  let layer = null;
  function ripple(e) {
    if (still() || e.button > 0) return;
    const el = e.target.closest(SEL); if (!el || el.disabled || el.closest('[data-noripple]')) return;
    const r = el.getBoundingClientRect(); if (r.width < 24 || r.height < 18 || r.width > innerWidth * 1.2) return;
    if (!layer) { layer = document.createElement('div'); layer.className = 'rpl-layer'; document.body.appendChild(layer); }
    const cs = getComputedStyle(el), box = document.createElement('div'), dot = document.createElement('i');
    box.className = 'rpl-box'; box.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:${cs.borderRadius}`;
    const x = e.clientX - r.left, y = e.clientY - r.top, d = Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y)) * 2;
    dot.style.cssText = `left:${x - d / 2}px;top:${y - d / 2}px;width:${d}px;height:${d}px`;
    // لون الموجة: فاتح على الزراير الغامقة، وغامق شوية على الفاتحة
    // الزرار من غير خلفية (أو شبه شفاف): بنبص على خلفية الصفحة (الغامق = موجة فاتحة)
    const lumOf = c => { const b = String(c || '').match(/\d+(\.\d+)?/g); return b && b.length >= 3 && (b[3] == null || +b[3] > 0.4) ? (0.299 * b[0] + 0.587 * b[1] + 0.114 * b[2]) / 255 : null; };
    let lum = lumOf(cs.backgroundColor); if (lum == null) lum = lumOf(getComputedStyle(document.body).backgroundColor); if (lum == null) lum = 1;
    dot.style.background = lum < 0.55 ? 'rgba(255,255,255,.28)' : 'rgba(29,79,184,.14)';
    box.appendChild(dot); layer.appendChild(box);
    const grow = dot.animate([{ transform: 'scale(0)', opacity: 1 }, { transform: 'scale(1)', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' });
    let gone = false; const fade = () => { if (gone) return; gone = true; const f = box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, delay: Math.max(0, 140 - (grow.currentTime || 0) / 3), fill: 'forwards' }); f.onfinish = () => box.remove(); };
    const up = () => { removeEventListener('pointerup', up, true); removeEventListener('pointercancel', up, true); fade(); };
    addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true); setTimeout(fade, 900);
  }
  document.addEventListener('pointerdown', ripple, { capture: true, passive: true });
  // السكرول: الموجة بتختفي على طول (كانت هتفضل متعلّقة مكانها والكارت بيتحرك)
  document.addEventListener('scroll', () => { if (layer) layer.innerHTML = ''; }, { capture: true, passive: true });

  /* ---------- 3) القايمة بتتمط ---------- */
  const iOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!iOS) {
    let sc = null, y0 = 0, edge = 0, cur = 0;
    const box = t => t.closest && t.closest('.view.on, #sheet:not([hidden])');
    document.addEventListener('touchstart', e => { if (still() || e.touches.length !== 1) return; sc = box(e.target); y0 = e.touches[0].clientY; edge = 0; cur = 0; }, { passive: true });
    document.addEventListener('touchmove', e => {
      if (!sc) return; const dy = e.touches[0].clientY - y0;
      if (!edge) { const top = sc.scrollTop <= 0, bot = sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 1; edge = dy > 6 && top ? 1 : dy < -6 && bot ? -1 : 0; if (!edge) { if (Math.abs(dy) > 12) sc = null; return; } }
      const pull = Math.max(0, edge * dy); cur = Math.min(0.055, pull / 2600) ;   // بحد أقصى 5.5% زي أندرويد
      sc.style.transformOrigin = edge > 0 ? '50% 0' : '50% 100%'; sc.style.transform = `scaleY(${1 + cur})`;
    }, { passive: true });
    const end = () => {
      if (!sc || !cur) { sc = null; return; } const el = sc; sc = null;
      const an = el.animate([{ transform: el.style.transform }, { transform: 'scaleY(1)' }], { duration: 420, easing: window.RdSpring || 'cubic-bezier(.2,.8,.2,1)' });
      el.style.transform = ''; an.onfinish = () => { el.style.transformOrigin = ''; };
    };
    document.addEventListener('touchend', end, { passive: true }); document.addEventListener('touchcancel', end, { passive: true });
  }

  /* ---------- حركات صغيرة (خالد 2026-12-05، موك أب ui-moments). الستايل في app.css (.mo-*) ---------- */
  // 8) المفتاح بيتمط وهو رايح. بعد الدوسة (بعد ما الكود بتاعه يقلبه)؛ لو الشاشة رسمته من جديد بناخد الجديد من نفس المكان، ولو ماتقلبش مفيش حركة
  document.addEventListener('click', e => {
    let s = e.target && e.target.closest ? e.target.closest('.sw') : null; if (!s || still()) return;
    const p = s.parentElement, was = s.classList.contains('on');
    setTimeout(() => {
      if (!s.isConnected) { s = p && p.isConnected ? p.querySelector(':scope > .sw') : null; if (!s) return; }
      if (s.classList.contains('on') === was) return;
      s.classList.remove('mo-sw'); void s.offsetWidth; s.classList.add('mo-sw'); clearTimeout(s._moT); s._moT = setTimeout(() => s.classList.remove('mo-sw'), 380);
    }, 0);
  }, true);
  // 9) 🛒 بتتهز لما عدد الطلبات الجديدة يزيد (مش أول ما التطبيق يفتح، ولا لما تبدّل فرع)
  let lastNew = null, lastKey = '';
  function newOrders() {
    const S = window.OwnerStore && OwnerStore.S && OwnerStore.S(); if (!S) { const b0 = document.getElementById('t-more-n'); if (b0) b0.hidden = true; return; }
    const n = (S.orders || []).filter(o => OwnerStore.COL(o) === 'new').length;
    const f = window.Owner && Owner.full && Owner.full();
    const key = ((window.Branches && Branches.cur) ? String(Branches.cur()) : '') + (f && f.store ? ':f' : ':d');   // الفرع أو المصدر (الملخص / النسخة الكاملة) اتغيّر = بداية جديدة مش طلب جديد
    const was = key === lastKey ? lastNew : null; lastNew = n; lastKey = key;
    // المتجر بقى جوه "المزيد" (2026-12-08): العدد على "المزيد"، والهزة عليه
    const badge = document.getElementById('t-more-n'), on = !!document.querySelector('#tabs button[data-v="store"]:not([hidden])');
    if (badge) { badge.hidden = !(on && n); badge.textContent = on && n ? (n > 9 ? '9+' : n) : ''; }
    if (was == null || n <= was || still()) return;
    const ic = on && document.querySelector('#t-more b'); if (!ic) return;
    ic.classList.remove('mo-bell'); void ic.offsetWidth; ic.classList.add('mo-bell'); clearTimeout(ic._moT); ic._moT = setTimeout(() => ic.classList.remove('mo-bell'), 1300);
  }
  window.addEventListener('owner:data', () => setTimeout(newOrders, 0)); window.addEventListener('owner:full', () => setTimeout(newOrders, 0));
  window.RdMoments = { newOrders };
})();
