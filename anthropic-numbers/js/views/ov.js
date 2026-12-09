/* At a glance — the six numbers, what stands out, revenue vs cost over time */
registerView({ id:'ov',
  html: `
  <div class="srow" id="ov-tiles" style="grid-template-columns:repeat(3,1fr)"></div>

  ${sec({ t:'What stands out', h:['Quarterly revenue went from $1.4B in 3Q25 to $17.0B in 3Q26.', 'Serving customers already makes money (86% gross margin); training the next models (R&D) takes 56% of revenue.', 'The 9M26 net loss is mostly a non-cash mark on the Amazon notes; operations generated $6.6B of cash.'], b:`<div class="so" id="ov-so" style="grid-template-columns:repeat(3,1fr)"></div>`,
    n: src('quarterly P&L p.176', 'cost by function p.401 + earlier prospectus (6M)', 'statements of operations p.368', 'commitments p.189–190', 'share table p.37') + '. Click an item to open its page.' })}

  ${sec({ t:'Revenue vs total costs', h:['Costs exceeded revenue every quarter through 1Q26; in 2Q26 revenue passed costs for the first time (operating income +$1.0B).', '3Q26 fell back to −$0.6B: $5.0B of short-term compute and $2.0B of donations in shares.', 'GAAP: stock comp and donations are counted as costs.'], s:'GAAP — stock comp and donations included',
    ctl:`<div class="ctls">${perSeg('ov-p', ['A','N','Q'], 'Q')}</div>`,
    b:`<div id="ov-c"></div>`,
    n: src('statements of operations p.368', 'quarterly P&L p.176') + '. LTM = Oct 2025 – Sep 2026 (4Q25 + 9M26).' })}
  `,
  init(){
    const q = IS.Q, i = q.rev.length - 1, h = FUNC.H, j = h.rev.length - 1;
    const cash = BS.cash[3] + BS.st_investments[3];
    $('#ov-tiles').innerHTML = [
      tile('Revenue · 3Q26', bn(q.rev[i]), '<span class="up">+' + num((q.rev[i] / q.rev[i-4] - 1) * 100) + '%</span> vs 3Q25'),
      tile('LTM revenue', bn(IS.A.rev[3]), 'FY25: ' + bn(IS.A.rev[2])),
      tile(tip('Gross margin', 'Revenue less cost of revenue (compute to serve customers, plus some staff and overhead). Not the same as compute total: training sits in R&D.') + ' · 3Q26', pct((1 - h.cor[j] / h.rev[j]) * 100), 'FY25: ' + pct((1 - FUNC.A.cor[2] / FUNC.A.rev[2]) * 100)),
      tile('GAAP op. margin · 3Q26', pct(q.oi[i] / q.rev[i] * 100), '2Q26: <span class="up">+' + pct(q.oi[i-1] / q.rev[i-1] * 100) + '</span>'),
      tile('Cash + ST investments', bn(cash), 'Before ~' + bn(CAP.net_proceeds) + ' of IPO money'),
      tile(tip('Commitments', 'Compute and data-center contracts already signed: minimum payments over 2026–2045. Not debt today; payable as capacity is delivered.'), bn(COMMIT.aggregate_total), bn(COMMIT.due_next_12m) + ' due in 12 months')
    ].join('');

    const rd = h.rnd[j] / h.rev[j] * 100, gm = (1 - h.cor[j] / h.rev[j]) * 100;
    $('#ov-so').innerHTML = [
      ['Growth', '×' + num(q.rev[i] / q.rev[0]), 'Quarterly revenue, 1Q25 → 3Q26', C.conn, 'rev'],
      ['Serving vs training', pct(gm) + ' / ' + pct(rd), 'Gross margin vs ' + tip('R&D', 'Mostly compute for training models and research, plus researchers.') + ' as % of revenue, 3Q26', C.deep, 'cost'],
      ['First profit', '+' + bn(q.oi[i-1]), 'GAAP operating income, 2Q26 — back to ' + bn(q.oi[i]) + ' in 3Q26', C.pos, 'pl'],
      ['Net loss · 9M26', bn(IS.N.ni[1], 0), bn(IS.N.fv[1], 0) + ' of it is the ' + tip('Amazon notes revaluation', 'Notes that convert into Anthropic shares at a fixed price. Booked at what the shares are worth, so a higher valuation = a bigger non-cash loss.'), C.neg, 'pl'],
      ['Signed spend', bn(COMMIT.aggregate_total, 0), '≈ ' + num(COMMIT.aggregate_total / IS.A.rev[3]) + '× LTM revenue', C.steel, 'com'],
      ['Dilution', num(SHARES.fully_diluted_total / 1e9, 1) + 'B shares', 'Fully diluted vs ' + num((SHARES.outstanding_A + SHARES.outstanding_N_ex_pbf + SHARES.public_benefit_fund) / 1e9, 1) + 'B outstanding', C.sky, 'dil']
    ].map(([k, v, d, c, go]) => `<div class="i" style="--c:${c};cursor:pointer" onclick="goView('${go}')"><div class="k">${k}</div><div class="v">${v}</div><div class="d">${d}</div></div>`).join('');

    const cfg = p => {
      const rev = isLine('rev', p), opx = isLine('opex', p), oi = isLine('oi', p);
      return { labels: PER[p], fmt: v => bn(v), transpose:true, seriesHead:'$',
        series: [
          { key:'rev', label:'Revenue', color:C.conn, data:rev },
          { key:'opx', label:'Total operating costs', color:C.grey, data:opx },
          { key:'om', label:'GAAP operating margin', color:C.neg, type:'line', axis:'y2', fmt:v => pct(v), data: ratio(oi, rev) }
        ],
        tableNote: p === 'A' ? 'FY23 margin −1,344% sits off the chart (axis floor −300%); the table has it.' : '',
        extra: c => { rightAxes(true)(c); if(p === 'A') c.options.scales.y2.min = -300; } };
    };
    let blk = chartBlock($('#ov-c'), cfg('Q'));
    pills('#ov-p', p => { blk.chart.destroy(); blk = chartBlock($('#ov-c'), cfg(p)); });
  }
});
