/* GAAP P&L — the full statement (nothing adjusted away) and the walk from operating income to net loss */
const PL_ROWS = [
  ['h', 'Revenue'], ['m', 'Revenue', 'rev'],
  ['h', 'Operating costs'], ['l', 'Compute & infrastructure', 'compute'], ['l', 'Personnel', 'people'], ['o', 'of which stock-based comp', 'sbc'],
  ['l', 'Sales, marketing & partners', 'smp'], ['l', 'Other operating & admin', 'other'], ['o', 'of which donation matching (in shares)', 'char'],
  ['l', 'Bartz settlement (one-off)', 'bartz'], ['m', 'Total operating costs', 'opex'],
  ['m', 'Operating income', 'oi'],
  ['h', 'Below operating income'], ['l', 'Interest income', 'int'], ['l', 'Amazon notes revaluation (non-cash)', 'fv'],
  ['l', 'Partner financing & other (non-cash)', 'oth'], ['l', 'Income tax (expense)', 'tax'], ['m', 'Net income', 'ni']
];

registerView({ id:'pl',
  html: `
  ${sec({ t:'Income statement — GAAP', h:['Operating income turned positive in 2Q26 (+$1.0B) and went back to −$0.6B in 3Q26.', 'Personnel includes stock comp and Other operating & admin includes donations paid in shares: neither is cash.', 'Below operating income, the Amazon notes revaluation drives the net loss, and it is non-cash.'], s:'Stock comp and donations stay in. Below the line, two non-cash marks dominate',
    ctl:`<div class="ctls">${perSeg('pl-p', ['A','N','Q'], 'Q')}${seg('pl-u', 'Show', [['usd','$M'],['pct','% of revenue']], 'usd')}</div>`,
    b:`<div class="tw" id="pl-t"></div>`,
    n: src('statements of operations p.368', 'quarterly P&L and stock comp p.176', 'donation matching p.179', 'other income p.399') })}

  ${sec({ t:'From operating income to net loss', h:['9M26: operating loss −$1.3B, net loss −$104.0B.', 'The gap is mostly the Amazon notes revaluation: the notes are booked at what Anthropic\'s shares are worth, so a higher valuation shows up as a loss.', 'Interest income on the cash raised added $2.4B in 9M26.'], s:'Pick a period',
    ctl:`<div class="ctls">${perSeg('pl-bp', ['A','N','Q'], 'N', 'View')}<div><span class="ctl-l">Period</span><select id="pl-bs" class="fbg" style="padding:6px 10px;font:600 12px Inter"></select></div></div>`,
    b:`<div class="srow" id="pl-bk" style="margin-bottom:16px"></div><div class="leg" id="pl-bl"></div><div class="ch-wrap"><canvas id="pl-bc"></canvas></div>
       <details class="tbl"><summary>Data table</summary><div class="tw" id="pl-bt"></div></details>`,
    n: src('statements of operations p.368', 'fair value p.391–393') + '. ' +
      tip('Amazon notes revaluation', 'Amazon lent $8.0B (2023–25) in notes that convert into shares at $2.09 and $5.05. They are booked at what those shares are worth: a higher valuation = a bigger loss. No cash moves.') + ' · ' +
      tip('Partner financing', 'Commitments to sell preferred stock to Google and Amazon at $259 a share (pre-split) and AMD\'s purchase commitment, marked to market. Non-cash.') })}
  `,
  init(){
    let p = 'Q', u = 'usd';
    const val = (k, pp) => k === 'sbc' ? sbcLine(pp) : k === 'char' ? charLine(pp) : isLine(k, pp);
    const drawT = () => {
      const L = PER[p], rev = val('rev', p);
      const cell = (x, i) => { if(x == null) return '—'; const v = x;
        const s = u === 'pct' ? pct(v / rev[i] * 100) : num(v); return v < 0 ? `<span class="neg">${s}</span>` : s; };
      const rows = PL_ROWS.map(([kind, label, k]) => kind === 'h'
        ? `<tr class="h"><td colspan="${L.length + 1}">${label}</td></tr>`
        : `<tr class="${kind}"><td>${label}${info(label)}</td>${val(k, p).map((x, i) => `<td>${cell(x, i)}</td>`).join('')}</tr>`).join('');
      $('#pl-t').innerHTML = `<table class="pl"><thead><tr><th>${u === 'pct' ? '% of revenue' : '$ millions'}</th>${L.map(l => `<th>${l}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>`;
    };
    pills('#pl-p', x => { p = x; drawT(); });
    pills('#pl-u', x => { u = x; drawT(); });
    drawT();

    /* bridge: operating income → net income, floating bars */
    let bp = 'N', bi = PER.N.length - 1, chart = null;
    const steps = [ ['oi','Operating income', C.steel], ['int','Interest income', C.pos], ['fv','Amazon notes revaluation', C.neg],
                    ['oth','Partner financing & other', C.neg], ['tax','Income tax', C.grey], ['ni','Net income', C.navy || '#1E2733'] ];
    const fillSel = () => { $('#pl-bs').innerHTML = PER[bp].map((l, i) => `<option value="${i}"${i === bi ? ' selected' : ''}>${l}</option>`).join(''); };
    const drawB = () => {
      const v = k => isLine(k, bp)[bi];
      const vals = { oi:v('oi'), int:v('int'), fv:v('fv'), oth:v('oth'), tax:-v('tax'), ni:v('ni') };
      let run = 0; const bars = steps.map(([k]) => {
        if(k === 'oi' || k === 'ni'){ run = vals[k]; return [0, vals[k]]; }
        const a = run; run += vals[k]; return [a, run]; });
      const rev = v('rev');
      $('#pl-bk').innerHTML = [ tile('Operating income', bn(vals.oi), pct(vals.oi / rev * 100) + ' of revenue'),
        tile('Non-cash marks', bn(vals.fv + vals.oth), 'Notes revaluation + partner financing'),
        tile('Net income', bn(vals.ni), pct(vals.ni / rev * 100) + ' of revenue') ].join('');
      $('#pl-bl').innerHTML = steps.map(([, l, c]) => `<span class="li"><span class="ls" style="background:${c}"></span>${l}${info(l)}</span>`).join('');
      if(chart) chart.destroy();
      chart = new Chart($('#pl-bc'), { type:'bar', data:{ labels:steps.map(s => s[1]),
        datasets:[{ data:bars, backgroundColor:steps.map(s => s[2]), borderRadius:3, maxBarThickness:70 }] },
        options:{ responsive:true, maintainAspectRatio:false, plugins:{ legend:{display:false},
          tooltip:{ ...TIP, callbacks:{ label: c => ' ' + bn(vals[steps[c.dataIndex][0]]) } } },
          scales:{ x:{ grid:{display:false} }, y:{ position:'right', grid:{color:'#EEF1F5'}, ticks:{ callback:x => bn(x, 0) } } } } });
      zoomable(chart);
      $('#pl-bt').innerHTML = table(['Step', PER[bp][bi] + ' ($M)'], steps.map(([k, l]) => [l, num(vals[k])]));
    };
    pills('#pl-bp', x => { bp = x; bi = PER[bp].length - 1; fillSel(); drawB(); });
    $('#pl-bs').onchange = e => { bi = +e.target.value; drawB(); };
    fillSel(); drawB();
  }
});
