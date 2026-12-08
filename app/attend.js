/* الحضور على موبايل الصاحب (خالد 2026-12-08: "عايز برنامج صاحب المحل يقدر يتابع الحضور"). البيانات = جزء 'att' المتشفّر من الكاشير (main.js attOwnerPart).
   - الوردية ← دلوقتي: كارت "⏰ الحضور النهارده" (كل موظف: حالته، الساعة، منين سجّل، و⚠ لو فيه).
   - الرئيسية: كارت "محتاج قرارك" بس لو فيه إجازة مستنية / راوتر جديد / يوم فات من غير تسجيل. القرار بيتبعت للكاشير (approve + att) وهو اللي بيسجّل. */
(function () {
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const pad = n => String(n).padStart(2, '0');
  const t12 = ts => { if (!ts) return ''; const d = new Date(ts), h = d.getHours(); return (h % 12 || 12) + ':' + pad(d.getMinutes()) + ' ' + (h < 12 ? 'ص' : 'م'); };
  const hm12 = s => { const [h, m] = String(s || '0:0').split(':').map(Number); return (h % 12 || 12) + ':' + pad(m || 0) + ' ' + (h < 12 ? 'ص' : 'م'); };
  const DAYS = ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'];
  const dlabel = d => { const [y, m, dd] = String(d).split('-').map(Number); const x = new Date(y, m - 1, dd); return DAYS[x.getDay()] + ' ' + dd + '/' + m; };
  const durM = m => { m = Math.max(0, Math.round(+m || 0)); const h = Math.floor(m / 60), r = m % 60; return !h ? r + ' د' : !r ? h + ' س' : h + ' س ' + r + ' د'; };
  const VIA = { wifi: '📶 واي فاي', gps: '📍 موقع', btn: '📱 موبايل', pin: '🔑 الكاشير' };
  const sent = () => (window.__attSent = window.__attSent || {});
  const P = () => { const p = (window.Owner && Owner.full && Owner.full()) || (window.OwnerFull && OwnerFull.parts && OwnerFull.parts()); return p && p.att && p.att.v === 1 ? p.att : null; };

  // حالة كل موظف النهارده: [لون، أيقونة، كلمة، تفاصيل]
  function state(x) {
    const r = x.rec;
    if (r && r.in) {
      if (r.out && r.brk) return ['or', '☕', 'في بريك', 'من ' + t12(r.out)];
      if (r.out) return [r.early ? 'or' : 'mut', '🏁', 'مشي', t12(r.out) + (r.early ? ' · بدري ' + durM(r.early) + (r.outWhy ? ' · ' + r.outWhy : '') : '')];
      const k = r.kind === 'late' ? ['rd', '🔴', 'متأخر ' + durM(r.min)] : r.kind === 'green' ? ['gr', '🟢', 'بدري ' + durM(r.min)] : ['gr', '✓', 'في ميعاده'];
      return [k[0], k[1], k[2], 'جه ' + t12(r.in) + ' · ' + (VIA[r.via] || '')];
    }
    if (x.st === 'leave') return ['mut', '🌴', 'إجازة', x.leave && x.leave.reason ? x.leave.reason : ''];
    if (x.st === 'off') return ['mut', '😴', 'يوم أجازته', ''];
    if (x.st === 'absent') return ['rd', '⚫', 'غياب', ''];
    if (x.st === 'closed') return ['mut', '🔒', 'المحل مقفول', ''];
    if (x.st === 'missing') return ['rd', '⏳', 'لسه ماجاش', x.start ? 'ورديته ' + t12(x.start) : ''];
    return ['mut', '🕘', 'لسه بدري', x.start ? 'ورديته ' + t12(x.start) : ''];
  }
  function nowCard() {
    const A = P(); if (!A || !A.on || !(A.list || []).length) return '';
    const L = A.list, inN = L.filter(x => x.rec && x.rec.in && !x.rec.out).length, miss = L.filter(x => !(x.rec && x.rec.in) && x.st === 'missing').length;
    return `<div class="card att-o"><div class="lbl">⏰ الحضور النهارده <span class="att-sum">${inN} في المحل${miss ? ` · <b class="r">${miss} لسه ماجوش</b>` : ''}</span></div>
      ${L.map(x => { const [c, ic, w, sub] = state(x), r = x.rec;
        return `<div class="att-r"><i class="att-ic ${c}">${ic}</i><div class="att-t"><b>${esc(x.name)}</b><small>${esc(sub)}</small>${x.sh ? `<small class="att-sh">${esc(x.sh.ic || '')} ${esc(x.sh.n)} <span>${hm12(x.sh.from)} – ${hm12(x.sh.to)}</span></small>` : ''}${r && r.flag ? `<small class="att-fl">⚠ ${esc(r.flag)}</small>` : ''}${r && r.reason ? `<small>📝 ${esc(r.reason)}</small>` : ''}</div><span class="att-st ${c}">${esc(w)}</span></div>`; }).join('')}</div>`;
  }
  // اللي محتاج قرار الصاحب (من غير اللي اتبعت قراره ولسه الكاشير ماردّش)
  function todo() {
    const A = P(); if (!A || !A.on) return null;
    const S = sent();
    return { leaves: (A.leaves || []).filter(l => !S['l' + l.id]), cand: (A.cand || []).filter(w => !S['w' + w.b]), pend: (A.pend || []).filter(p => !S['p' + p.sid + p.d + p.shift]) };
  }
  const av = (c, ic) => `<i class="av ${c}"><svg class="ti"><use href="#i-${ic}"/></svg></i>`;
  function todoN() { const T = todo(); return T ? T.leaves.length + T.cand.length + T.pend.length : 0; }
  // صفوف جوه "محتاجك" في الرئيسية (2026-12-08: كارت واحد لكل اللي مستني قرار)
  function homeCard() {
    const T = todo(); if (!T) return '';
    const n = T.leaves.length + T.cand.length + T.pend.length; if (!n) return '';
    const lv = T.leaves.map(l => `<div class="apr-r">${av('g', 'leaf')}<div class="t"><b>${esc(l.name)} طالب إجازة</b><small>${dlabel(l.d)} · ${esc(l.reason)}</small></div>
      <div class="apr-b"><button class="no" data-attl="${esc(l.id)}" aria-label="ارفض">✕</button><button class="ok" data-attl="${esc(l.id)}" data-ok="1">وافق</button></div></div>`).join('');
    const wf = T.cand.map(w => `<div class="apr-r col"><div class="apr-h">${av('b', 'wifi')}<div class="t"><b>راوتر جديد${w.n ? ' — ' + esc(w.n) : ''}</b><small>${w.by ? 'سجّل منه ' + esc(w.by) + ' · ' : ''}<bdi dir="ltr">${esc(w.b)}</bdi></small></div></div>
      <div class="apr-b"><button class="no" data-attw="${esc(w.b)}" aria-label="ارفض">✕</button><button class="ok" data-attw="${esc(w.b)}" data-ok="1">ده واي فاي المحل</button></div></div>`).join('');
    // الأيام اللي فاتت ممكن تبقى كتير (14 يوم × الموظفين): أول 3 بس، والباقي بزرار
    const pd = (pendAll ? T.pend : T.pend.slice(0, 3)).map(p => `<div class="apr-r col"><div class="apr-h">${av('r', 'user')}<div class="t"><b>${esc(p.name)} ماسجّلش حضور</b><small>${dlabel(p.d)}${p.sh ? ` · ${esc(p.sh.n)} ${hm12(p.sh.from)}` : ''}</small></div></div>
      <div class="apr-b"><button class="ok2" data-attp="closed" data-sid="${esc(p.sid)}" data-d="${esc(p.d)}" data-sh="${esc(p.shift)}">المحل مقفول</button><button class="ok2" data-attp="leave" data-sid="${esc(p.sid)}" data-d="${esc(p.d)}" data-sh="${esc(p.shift)}">إجازة</button><button class="no" data-attp="absent" data-sid="${esc(p.sid)}" data-d="${esc(p.d)}" data-sh="${esc(p.shift)}">غياب</button></div></div>`).join('');
    const more = !pendAll && T.pend.length > 3 ? `<button class="att-more" data-attmore="1">كمان ${T.pend.length - 3} ${T.pend.length - 3 === 1 ? 'يوم' : 'أيام'} من غير تسجيل ‹</button>` : '';
    return `<div class="att-h">${lv}${wf}${pd}${more}</div>`;
  }
  let pendAll = false;
  const WHAT = { absent: 'غياب', leave: 'إجازة', closed: 'المحل كان مقفول' };
  document.addEventListener('click', e => {
    if (e.target.closest('[data-attmore]')) { pendAll = true; if (window.Owner) Owner.repaint(); return; }
    const b = e.target.closest('[data-attl],[data-attw],[data-attp]'); if (!b || !window.OwnerLink) return;
    const ok = !!b.dataset.ok;
    let att, key, label;
    if (b.dataset.attl) { const A = P(), l = A && (A.leaves || []).find(x => x.id === b.dataset.attl); if (!l) return; if (!ok && !confirm('ترفض إجازة ' + l.name + ' يوم ' + dlabel(l.d) + '؟')) return; att = { a: 'leave', id: l.id, ok }; key = 'l' + l.id; label = (ok ? '✓ إجازة ' : '✕ رفض إجازة ') + l.name; }
    else if (b.dataset.attw) { const bs = b.dataset.attw; att = { a: 'wifi', b: bs, ok }; key = 'w' + bs; label = ok ? '📶 واي فاي المحل اتأكد' : '📶 الراوتر اترفض'; }
    else { const what = b.dataset.attp, d = b.dataset.d; att = { a: 'decide', sid: b.dataset.sid, d, shift: b.dataset.sh, what }; key = 'p' + b.dataset.sid + d + b.dataset.sh; label = WHAT[what] + ' · ' + dlabel(d); }
    b.closest('.apr-b').querySelectorAll('button').forEach(x => { x.disabled = true; });
    OwnerLink.submit({ kind: 'approve', att }, label).then(r => {
      if (r && r.error) { b.closest('.apr-b').querySelectorAll('button').forEach(x => { x.disabled = false; }); window.Owner && Owner.toast(r.error, true); return; }
      sent()[key] = 1; if (window.Owner) { Owner.toast('📤 اتبعت للكاشير'); Owner.repaint(); }
    });
  });
  window.OwnerAtt = { nowCard, homeCard, todoN, state };
})();
