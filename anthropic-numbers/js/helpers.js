/* ═════════════ HELPERS — Anthropic-specific, loaded after core.js and data.js ═════════════
   Periods: A = FY23 · FY24 · FY25 · LTM Sep-26   N = 9M25 · 9M26   Q = 1Q25…3Q26   H = 1H25 · 3Q25 · 4Q25 · 1H26 · 3Q26
   (H exists because the earlier prospectus gives six months to Jun 30: Q1 and Q2 cannot be separated, Q3 can.) */
const PL = { A:'Annual', N:'9M', Q:'Quarterly', H:'H1 + Q3' };
const perSeg = (id, keys, active, label) => seg(id, label || 'Period', keys.map(k => [k, PL[k]]), active);

/* hover definition: tip('NRR', 'Net revenue retention: …') */
const tip = (t, d) => `<span class="tip" data-tip="${d.replace(/"/g, '&quot;')}">${t}</span>`;

const pct = (x, d=0) => x == null || !isFinite(x) ? '—' : (x < 0 ? '−' : '') + Math.abs(x).toFixed(d) + '%';
const bn = (m, d=1) => m == null ? '—' : (m < 0 ? '−' : '') + '$' + (Math.abs(m) / 1000).toFixed(d) + 'B';
const ratio = (a, b) => a.map((v, i) => v == null || !b[i] ? null : v / b[i] * 100);
const add = (...xs) => xs[0].map((_, i) => xs.reduce((s, a) => s + (a[i] || 0), 0));
const neg = a => a.map(v => v == null ? null : -v);
/* quarterly array (1Q25…3Q26) → H periods (1H25, 3Q25, 4Q25, 1H26, 3Q26) */
const toH = q => [q[0] + q[1], q[2], q[3], q[4] + q[5], q[6]];
/* income-statement line for any period set (H built from the quarters) */
const isLine = (k, p) => p === 'H' ? toH(IS.Q[k]) : IS[p][k];
const sbcLine = (p) => p === 'H' ? toH(SBC.Q) : SBC[p];
const charLine = (p) => p === 'H' ? toH(CHAR.Q) : CHAR[p];

/* both value axes on the right (portal rule); y2 = % axis, outboard */
const rightAxes = (pctAxis) => c => {
  c.options.scales.y.position = 'right';
  if(pctAxis) c.options.scales.y2 = { position:'right', weight:1, grid:{display:false}, ticks:{ callback:v => v + '%' } };
};

/* one source line per section: src('176', 'quarterly P&L') */
const src = (...parts) => '<b>Source:</b> Anthropic 424B4 (Dec 2026) — ' + parts.join(' · ');

/* floating-bar bridge. steps: [[key, label, color, isTotal]], vals: {key: $M}. Totals start at 0; the rest float on a running sum.
   Draws into #<id>-l (legend), #<id>-c (canvas), #<id>-t (table). Returns the Chart. */
function bridge(id, steps, vals, head, old, f){
  f = f || { tip: v => bn(v), axis: v => bn(v, 0), cell: v => num(v) };
  if(old) old.destroy();
  let run = 0;
  const bars = steps.map(([k, , , tot]) => { if(tot){ run = vals[k]; return [0, run]; } const a = run; run += vals[k]; return [a, run]; });
  $('#' + id + '-l').innerHTML = steps.map(([, l, c]) => `<span class="li"><span class="ls" style="background:${c}"></span>${l}${info(l)}</span>`).join('');
  const ch = new Chart($('#' + id + '-c'), { type:'bar', data:{ labels:steps.map(s => s[1]),
    datasets:[{ data:bars, backgroundColor:steps.map(s => s[2]), borderRadius:3, maxBarThickness:70 }] },
    options:{ responsive:true, maintainAspectRatio:false, plugins:{ legend:{display:false},
      tooltip:{ ...TIP, callbacks:{ label: c => ' ' + f.tip(vals[steps[c.dataIndex][0]]) } } },
      scales:{ x:{ grid:{display:false}, ticks:{ autoSkip:false, maxRotation:0, callback(v){ const l = this.getLabelForValue(v); return l.length > 16 ? l.split(' & ').join(' &\n').split('\n') : l; } } },
               y:{ position:'right', grid:{color:'#EEF1F5'}, ticks:{ callback:x => f.axis(x) } } } } });
  zoomable(ch);
  $('#' + id + '-t').innerHTML = table(['Step', head], steps.map(([k, l]) => [l, f.cell(vals[k])]));
  return ch;
}
const bridgeBox = id => `<div class="leg" id="${id}-l"></div><div class="ch-wrap"><canvas id="${id}-c"></canvas></div><details class="tbl"><summary>Data table</summary><div class="tw" id="${id}-t"></div></details>`;

/* ═════ What each line is — shown as ⓘ next to legend items, bridge steps and P&L rows (info(label)).
   Wording follows the 424B4 (MD&A components of results p.162–165; Note 8 functional presentation). ═════ */
const DEF = {
  'Revenue': 'What customers paid for using Claude: pay-per-use (tokens) plus subscriptions. Booked in full (gross), including sales billed through AWS, Google Cloud and Azure; the cloud fee is an expense in Sales & marketing.',
  'Total operating costs': 'All operating expenses, GAAP: compute, personnel (incl. stock comp), sales & marketing, other operating & admin (incl. donations in shares), and the 2025 Bartz settlement.',
  'GAAP operating margin': 'Operating income ÷ revenue. Stock comp and donations in shares are included as costs.',
  'Operating income': 'Revenue less all operating costs, GAAP.',
  'Tokens (pay per use)': 'Consumption revenue: customers pay per token (pieces of text the model reads and writes), priced by model. Recognized as used. 79% of 9M26 revenue.',
  'Subscriptions (flat fee)': 'Fixed fee for a usage level (Pro, Max, enterprise plans), generally 12 months or less, prepaid monthly or yearly and recognized evenly over the term. 21% of 9M26 revenue.',
  'United States': 'Revenue from customers in the United States.',
  'International': 'Revenue from customers outside the US.',
  'YoY growth': 'Change vs the same period a year earlier.',
  'QoQ growth': 'Change vs the previous quarter.',
  'Compute & infrastructure': 'Chips and data centers for every workload: training, research, serving customers and internal use. Mostly fees to cloud providers (committed and on-demand), plus colocation, equipment leases, power and, from 2026, depreciation of owned servers. The largest cost.',
  'Personnel': 'Salaries, bonuses, benefits, payroll taxes and stock-based compensation (options, RSUs, RSAs). Stock comp is the largest part.',
  'Sales, marketing & partners': 'Mainly fees paid to channel partners (AWS, Google Cloud, Azure keep a fee on what they bill) and marketing and advertising.',
  'Other operating & admin': 'Mainly donation matching paid in shares, data-quality and evaluation vendors, IT and software, payment processing, facilities, professional services, non-income taxes.',
  'Bartz settlement': 'One-off $1.5B charge in 2025 to settle a copyright class action (Bartz v. Anthropic) over material used to train models. Approved by the court in July 2026.',
  'Bartz settlement (one-off)': 'One-off $1.5B charge in 2025 to settle a copyright class action (Bartz v. Anthropic) over material used to train models. Approved by the court in July 2026.',
  'Cost of revenue (serving customers)': 'Substantially all compute to serve paying customers (answering their requests), plus some staff and overhead. Revenue less this = gross profit.',
  'R&D (training & research)': 'Compute to train new models, run research and internal use of Claude, plus researchers and engineers (incl. stock comp), software and overhead.',
  'Sales & marketing': 'Channel partner fees (clouds), marketing and advertising, sales staff, and compute to give free access to Claude.',
  'G&A (incl. donations)': 'Donation matching paid in shares, administrative staff, facilities, legal fees, non-income taxes, overhead.',
  'Revenue = 100%': 'Reference line: bars above it mean costs exceeded revenue.',
  'Gross margin': 'Revenue less cost of revenue, as % of revenue: what is left after serving customers. Excludes training (R&D) and cloud fees (Sales & marketing).',
  'R&D as % of revenue': 'Training and research cost per $1 of revenue.',
  'Revenue per $1 of compute': 'Revenue ÷ compute & infrastructure expense. Falls when large blocks of new or short-term compute arrive before the revenue they support.',
  'of which stock-based comp': 'Employee pay in shares (options, RSUs). An expense, but no cash leaves; the cost is more shares.',
  'of which donation matching (in shares)': 'Anthropic matches employees\' pledged donations with its own shares. Booked as expense; no cash.',
  'Interest income': 'Interest earned on cash and short-term investments (mostly US Treasuries, agency and corporate debt). Cash.',
  'Amazon notes revaluation (non-cash)': 'Amazon lent cash in notes that convert into Anthropic shares at a fixed price. The notes are booked at what those shares are worth, so a higher Anthropic valuation is booked as a loss. No cash moves.',
  'Amazon notes revaluation': 'Amazon lent cash in notes that convert into Anthropic shares at a fixed price. The notes are booked at what those shares are worth, so a higher Anthropic valuation is booked as a loss. No cash moves.',
  'Partner financing & other (non-cash)': 'Mainly fair-value changes of commitments to sell preferred stock to Google and Amazon and of AMD\'s purchase commitment, plus strategic investments and finance-lease interest.',
  'Partner financing & other': 'Mainly fair-value changes of commitments to sell preferred stock to Google and Amazon and of AMD\'s purchase commitment, plus strategic investments and finance-lease interest.',
  'Income tax (expense)': 'Income tax expense.',
  'Income tax': 'Income tax expense.',
  'Net income': 'Bottom line, GAAP, after interest income, non-cash marks and tax.',
  'Net loss': 'GAAP net loss for the period (starting point of the bridge).',
  'Operating cash flow': 'Cash generated by operations: net income with non-cash items added back and working-capital changes.',
  'Capex & lease prepayments': 'Cash paid for servers and equipment, prepayments on data-center leases, and finance-lease principal.',
  'Raised (preferred, notes, common)': 'Cash from investors: preferred stock, convertible notes, common stock and SAFEs, less buybacks.',
  'Put into ST investments (net)': 'Cash moved into short-term investments (net of sales and maturities). Still Anthropic\'s money.',
  'Net change in cash': 'Change in cash and cash equivalents for the period.',
  'Partner financing marks': 'Fair-value change of the commitments to sell preferred stock to Google and Amazon and of AMD\'s purchase commitment. Non-cash.',
  'Stock comp': 'Employee pay in shares. Expensed, but no cash.',
  'Donations in shares': 'Donation matching paid in Anthropic shares. Expensed, but no cash.',
  'D&A & other': 'Depreciation, amortization and other non-cash items.',
  'Working capital': 'Changes in receivables, prepaid, payables and accrued (incl. amounts owed to cloud partners), lease liabilities and deferred revenue.',
  'Cash': 'Cash and cash equivalents.',
  'Short-term investments': 'Mostly US Treasury, agency and corporate debt and commercial paper.',
  'Receivables': 'Amounts customers and cloud marketplaces owe Anthropic.',
  'PP&E + leased data centers': 'Owned servers and equipment plus the right to use leased data centers and equipment.',
  'Other': 'Prepaid and other current assets, restricted cash, goodwill, other long-term assets.',
  'Amazon notes (fair value)': 'Amazon\'s convertible notes, booked at what the shares they convert into are worth, not at the $6.2B principal owed.',
  'Amazon notes': 'Amazon\'s convertible notes, booked at what the shares they convert into are worth.',
  'Payables & accrued': 'Bills not yet paid and accrued expenses, incl. amounts owed to cloud partners.',
  'Deferred revenue': 'Cash received for subscriptions and usage not yet delivered.',
  'Lease liabilities': 'Present value of rent owed on leases that have started.',
  'Other liabilities': 'Other long-term liabilities.',
  'Preferred stock': 'Investors\' preferred shares. Sit outside equity until the IPO converts them to common.',
  'Equity': 'Assets less liabilities and preferred stock. Negative before the IPO because of the Amazon notes mark.',
  'Total equity': 'Assets less liabilities and preferred stock.',
  'Cash + ST investments': 'Cash, cash equivalents and short-term investments.',
  'Commitment': 'Signed obligations to pay for compute and infrastructure in the future.',
  'Purchase commitments (compute)': 'Non-cancelable compute purchase contracts, mostly with cloud providers.',
  'Finance leases': 'Leases treated as owning the asset (equipment). Started leases only.',
  'Operating leases': 'Rented data centers and offices. Started leases only.',
  'Commitments due': 'Payments due in each year under the contractual table ($320B). Excludes leases not started and contracts signed after Sep 30.',
  'LTM revenue (for scale)': 'Revenue Oct 2025 – Sep 2026, repeated across years only for scale. Not a forecast.',
  'Outstanding (ex fund)': 'Class A and Class N shares outstanding after the IPO, excluding the Public Benefit Fund.',
  'Public Benefit Fund': 'Shares given to Anthropic\'s own charity subsidiary: 5% of fully diluted at Jun-26.',
  'Amazon rollover notes': 'Amazon notes above its 12% ownership cap: they stay as notes after the IPO and convert quarterly as the cap allows.',
  'Donation matching': 'Shares committed to match employees\' donations.',
  'Options (net)': 'Employee options, net of shares that the exercise cash would buy back at $83 (treasury method).',
  'Unvested RSUs': 'Restricted stock units granted to employees, not yet vested.',
  'Acquisitions': 'Shares owed for acquisitions.',
  'Fully diluted': 'Every share that exists or is owed: outstanding plus fund, notes, donations, options, RSUs, acquisitions.',
  'Donation matching (shares)': 'Donation matching paid in Anthropic shares. Expensed, but no cash.',
  'Stock comp as % of revenue': 'Stock comp ÷ revenue.',
  'EV multiple': 'Enterprise value (market value less post-IPO cash) ÷ the revenue or gross-profit base.',
  'Compute committed': 'Fixed or "up to" dollars of compute committed to each partner.'
};
const info = l => DEF[l] ? `<span class="tip ii" data-tip="${DEF[l].replace(/"/g, '&quot;')}">ⓘ</span>` : '';

/* floating hover box for every .tip (fixed position: not clipped by tables or scroll containers) */
(() => {
  const box = document.createElement('div'); box.id = 'tipbox'; document.body.appendChild(box);
  document.addEventListener('mouseover', e => { const t = e.target.closest && e.target.closest('.tip'); if(!t) return;
    box.textContent = t.dataset.tip; box.style.display = 'block'; });
  document.addEventListener('mousemove', e => { if(box.style.display !== 'block') return;
    const w = box.offsetWidth, h = box.offsetHeight;
    box.style.left = Math.min(e.clientX + 12, innerWidth - w - 8) + 'px';
    box.style.top = (e.clientY + 16 + h > innerHeight ? e.clientY - h - 10 : e.clientY + 16) + 'px'; });
  document.addEventListener('mouseout', e => { const t = e.target.closest && e.target.closest('.tip');
    if(t && !t.contains(e.relatedTarget)) box.style.display = 'none'; });
})();
