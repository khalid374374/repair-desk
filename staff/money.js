/* تطبيق الموظف — 💰 فلوسي (خالد 2026-12-01). D.money من الكاشير (shift.js empMoney)، بيوصل بس لو صاحب المحل فاتح "الموظف يشوف فلوسه":
   { m, salary, rows: [{ k: inc/bonus/cut/off/def/att/deliv, amt (+/−), d, t, note, ... }], paid, paidList: [{ t, amt, note }], earned, left }
   المرتب كامل فوق، وتحته كل حاجة زوّدت أو نقصت، وكل سحب باليوم والساعة والسبب، وآخرها "باقيلك". عرض بس: مفيش أي زرار بيغيّر فلوس. */
(function () {
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const fmt = n => Math.round(Math.abs(Number(n) || 0)).toLocaleString('en-US');
  const pad = n => String(n).padStart(2, '0');
  const DAYS = ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'];
  const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const t12 = ts => { const d = new Date(ts), h = d.getHours(); return (h % 12 || 12) + ':' + pad(d.getMinutes()) + ' ' + (h < 12 ? 'ص' : 'م'); };
  const dayT = ts => { const d = new Date(ts); return DAYS[d.getDay()] + ' ' + d.getDate() + '/' + (d.getMonth() + 1); };
  const dayD = s => { const [y, m, d] = String(s || '').split('-').map(Number); if (!y) return ''; const x = new Date(y, m - 1, d); return DAYS[x.getDay()] + ' ' + d + '/' + m; };
  const monName = m => { const [y, mo] = String(m || '').split('-').map(Number); return mo ? MONTHS[mo - 1] + ' ' + y : ''; };
  const sign = v => (v < 0 ? '−' : '+');
  function rowOf(x) {
    const when = x.d ? dayD(x.d) : x.t ? dayT(x.t) : '';
    const L = {
      inc: ['⭐', 'حافز'], bonus: ['🎁', 'مكافأة'], cut: ['✂', 'خصم'],
      off: ['🌴', `غياب ${x.n || 0} يوم (إجازتك ${x.leave || 0})`], def: ['⚠', `عجز في الوردية ${x.shiftNo || ''}`],
      att: ['⏰', `النقط: 🟢 ${x.greens || 0} · 🔴 ${x.reds || 0} · ⚫ ${x.blacks || 0}`], deliv: ['🛵', `بونص توصيل (${x.n || 0} طلب × ${fmt(x.per)})`],
    }[x.k] || ['•', ''];
    const sub = [when, x.note ? '"' + esc(x.note) + '"' : '', x.k === 'off' && x.extra ? `${x.extra} يوم زيادة عن إجازتك` : ''].filter(Boolean).join(' · ');
    return `<div class="mr"><span class="mi">${L[0]}</span><div class="mt"><b>${esc(L[1])}</b>${sub ? `<small>${sub}</small>` : ''}</div><b class="ma num ${x.amt < 0 ? 'dn' : 'up'}" dir="ltr">${sign(x.amt)}${fmt(x.amt)}</b></div>`;
  }
  function html(D) {
    const M = D && D.money;
    if (!M) return `<div class="empty"><div class="e">💰</div>صاحب المحل لسه مافتحلكش تشوف فلوسك هنا.</div>`;
    const paid = (M.paidList || []).slice().sort((a, b) => b.t - a.t);
    const left = +M.left || 0;
    return `<div class="mo-top"><small>💼 مرتبك في ${esc(monName(M.m))}</small><div class="v num">${fmt(M.salary)}<i>ج</i></div>
        ${M.salary ? '' : '<div class="sub">صاحب المحل لسه ماكتبش مرتبك</div>'}</div>
      ${(M.rows || []).length ? `<div class="mcard"><h4>زوّد ونقص من المرتب</h4>${M.rows.map(rowOf).join('')}
        <div class="mr tot"><span class="mi">=</span><div class="mt"><b>المستحق</b></div><b class="ma num" dir="ltr">${fmt(M.earned)}</b></div></div>` : ''}
      <div class="mcard"><h4>💵 سحبت من المحل ${paid.length ? `<i>${paid.length}</i>` : ''}</h4>
        ${paid.length ? paid.map(x => `<div class="mr"><span class="mi">💵</span><div class="mt"><b>${dayT(x.t)} · ${t12(x.t)}</b>${x.note ? `<small>"${esc(x.note)}"</small>` : ''}</div><b class="ma num dn" dir="ltr">−${fmt(x.amt)}</b></div>`).join('') : '<p class="mn">لسه ماسحبتش حاجة الشهر ده.</p>'}
      </div>
      <div class="mo-left ${left < 0 ? 'neg' : ''}"><small>${left < 0 ? 'سحبت زيادة عن المستحق' : 'باقيلك'}</small><div class="v num">${fmt(left)}<i>ج</i></div>
        <div class="sub">${fmt(M.earned)} مستحق − ${fmt(M.paid)} سحبت</div></div>
      <p class="mn">الأرقام دي من الكاشير، ولو فيه حاجة مش مظبوطة كلّم صاحب المحل.</p>`;
  }
  window.Money = { html };
})();
