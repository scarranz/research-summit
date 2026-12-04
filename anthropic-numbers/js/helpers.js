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
  $('#' + id + '-l').innerHTML = steps.map(([, l, c]) => `<span class="li"><span class="ls" style="background:${c}"></span>${l}</span>`).join('');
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
