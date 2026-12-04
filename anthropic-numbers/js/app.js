/* ═════════════ APP — sidebar, top bar, routing (same shell as spacex-deep-dive) ═════════════ */
const NAV = [
  ['The numbers', [['ov','At a glance'], ['rev','Revenue'], ['cost','Where the money goes'], ['pl','GAAP P&L']]],
  ['Balance & cash', [['bs','Balance sheet'], ['cash','Cash flow']]],
  ['Obligations', [['com','Commitments'], ['who','Who is who'], ['dil','Shares & dilution']]],
  ['Reference', [['val','What $83 implies'], ['src','Sources & glossary']]]
];

function renderNav(){
  $('#snav').innerHTML = NAV.map(([sec, items]) => `<div class="snav-lbl">${sec}</div><div class="snav">` +
    items.map(([id, label]) => VIEWS[id]
      ? `<button class="ntb" data-view="${id}"><span class="dot"></span>${label}</button>`
      : `<button class="ntb soon" disabled><span class="dot"></span>${label}</button>`).join('') + '</div>').join('');
  $$('.ntb[data-view]').forEach(b => b.onclick = () => show(b.dataset.view));
}

function show(id){
  if(!VIEWS[id]) id = 'ov';
  $$('.ntb[data-view]').forEach(b => b.classList.toggle('active', b.dataset.view === id));
  Object.values(VIEWS).forEach(v => v.el.classList.toggle('active', v.id === id));
  const v = VIEWS[id];
  if(!v.built){ v.built = true; try { v.init && v.init(); } catch(e){ console.error('[view ' + id + ']', e); } }
  const label = NAV.flatMap(n => n[1]).find(n => n[0] === id);
  $('#tb-title').textContent = 'Anthropic · ' + (label ? label[1] : '');
  document.querySelector('.scroller').scrollTop = 0;
  try { history.replaceState(null, '', '#' + id); } catch(e) {}
}
window.goView = show;

function renderTopbar(){
  const q = IS.Q, i = q.rev.length - 1, h = FUNC.H, j = h.rev.length - 1;
  $('#tb-r').innerHTML = [
    ['Revenue 3Q26', bn(q.rev[i]), '×4 = ' + bn(q.rev[i] * 4) + ' annualized'],
    ['LTM revenue', bn(IS.A.rev[3]), 'Oct 2025 – Sep 2026'],
    ['Gross margin 3Q26', pct((1 - h.cor[j] / h.rev[j]) * 100), 'Revenue less cost of serving customers'],
    ['Cash + ST investments', bn(BS.cash[3] + BS.st_investments[3]), 'Sep 30 2026, before IPO proceeds'],
    ['IPO price', '$' + CAP.ipo_price, 'Class A']
  ].map(([l,v,s]) => `<div class="tb-m" title="${s}"><div class="tb-ml">${l}</div><div class="tb-mv">${v}</div></div>`).join('');
}

renderNav();
renderTopbar();
show((location.hash || '#ov').slice(1));
