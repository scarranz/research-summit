/* ═════════════ APP — sidebar, top bar, routing (same shell as spacex-deep-dive) ═════════════ */
const NAV = [
  ['Summary', [['ov','The story']]],
  ['1 · Revenue', [['rev','Revenue']]],
  ['2 · Costs & margins', [['cost','Costs & margins'], ['pl','GAAP P&L']]],
  ['3 · Commitments', [['com','Commitments']]],
  ['4 · Cash & balance', [['cash','Cash flow'], ['bs','Balance sheet']]],
  ['5 · Dilution & price', [['dil','Shares & dilution'], ['val','What $83 implies']]],
  ['Annex', [['who','Who is who'], ['src','Sources & glossary']]]
];

/* one sentence of fact at the top of each page */
function renderLeads(){
  const q = IS.Q.rev, i = q.length - 1, A = IS.A, N = IS.N;
  const om = (P, k) => pct(P.oi[k] / P.rev[k] * 100);
  const LEAD = {
    rev:  `Quarterly revenue went from ${bn(q[i-4])} to ${bn(q[i])} between 3Q25 and 3Q26.`,
    cost: `GAAP operating margin went from ${om(A, 2)} in FY25 to ${om(N, 1)} in 9M26.`,
    com:  `${bn(COMMIT.aggregate_total)} of compute and infrastructure is committed; ${bn(COMMIT.due_next_12m)} is due in the 12 months after Sep 30 2026.`,
    cash: `Operating cash flow was +${bn(CF.N.cfo[1])} in 9M26. The company expects significant net cash used in operating and investing activities for the foreseeable future.`,
    dil:  `${num((SHARES.outstanding_A + SHARES.outstanding_N_ex_pbf + SHARES.public_benefit_fund) / 1e9, 1)}B shares outstanding after the IPO; ${num(SHARES.fully_diluted_total / 1e9, 1)}B fully diluted.`
  };
  Object.entries(LEAD).forEach(([id, t]) => VIEWS[id].el.insertAdjacentHTML('afterbegin', `<p class="lead">${t}</p>`));
}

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
renderLeads();
renderTopbar();
show((location.hash || '#ov').slice(1));
