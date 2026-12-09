/* Where the money goes — the same costs two ways (by nature, by function), the margins, and compute */
const NAT = [ ['compute','Compute & infrastructure', C.deep], ['people','Personnel', C.sky], ['smp','Sales, marketing & partners', C.space],
              ['other','Other operating & admin', C.grey], ['bartz','Bartz settlement', C.neg] ];
const FUN = [ ['cor','Cost of revenue (serving customers)', C.conn], ['rnd','R&D (training & research)', C.deep], ['sm','Sales & marketing', C.space],
              ['ga','G&A (incl. donations)', C.grey], ['bartz','Bartz settlement', C.neg] ];

registerView({ id:'cost',
  html: `
  ${typeof CONSENSUS === 'undefined' ? '' : sec({ t:'Costs as % of revenue — reported and consensus', h:[`Consensus has compute at ${pct(CONSENSUS.compute[0] / CONSENSUS.rev[0] * 100)} of revenue in ${CONSENSUS.years[0]} (${pct(IS.N.compute[1] / IS.N.rev[1] * 100)} in 9M26) and ${pct(CONSENSUS.compute[1] / CONSENSUS.rev[1] * 100)} in ${CONSENSUS.years[1]}.`, `Consensus operating margin: ${pct(CONSENSUS.oi[0] / CONSENSUS.rev[0] * 100)} in ${CONSENSUS.years[0]}, ${pct(CONSENSUS.oi[1] / CONSENSUS.rev[1] * 100)} in ${CONSENSUS.years[1]}.`, 'Bloomberg consensus, not company guidance.'], s:'E = Bloomberg consensus, not company guidance',
    b:`<div class="tw" id="cost-e"></div>`,
    n:'Reported: 424B4 p.368. Estimates: Bloomberg (BST), local file, not part of the repository. Consensus lines are averaged separately and may not add exactly.' })}

  ${sec({ t:'Costs, two ways', h:['By function (what it was for): serving customers cost 14% of revenue in 3Q26; training and research (R&D) 56%.', 'By nature (what was bought): compute is the largest cost, 57% of revenue in 9M26, split between serving customers and training.', 'Cloud partner fees sit in Sales & marketing, not in cost of revenue: the gross margin does not include them.'], s:'Same total. By nature = what was bought · By function = what it was for',
    ctl:`<div class="ctls">${seg('cost-l', 'Lens', [['nat','By nature'],['fun','By function']], 'fun')}${seg('cost-u', 'Show', [['usd','$'],['pct','% of revenue']], 'pct')}${perSeg('cost-p', ['A','N','Q'], 'Q')}</div>`,
    b:`<div id="cost-c"></div>`,
    n: src('statements of operations p.368', 'quarterly P&L p.176', 'opex by function p.401') + ' + earlier prospectus (six months to Jun 30 2026). By function, Q1 and Q2 are not separable: "Quarterly" shows H1 + Q3.' })}

  ${sec({ t:'Margins', h:['Gross margin went from 44% in 3Q25 to 86% in 3Q26.', 'R&D is what separates the gross margin from the operating margin: 56% of revenue in 3Q26.', 'The company warns margins may compress when new compute comes online and as short-term compute rises.'], s:'Serving customers is profitable; training is what costs',
    ctl:`<div class="ctls">${perSeg('cost-mp', ['A','N','H'], 'H')}</div>`,
    b:`<div id="cost-m"></div>`,
    n: src('opex by function p.401', 'quarterly P&L p.176') + ' + earlier prospectus (6M). Gross margin = revenue less cost of revenue.' })}

  ${sec({ t:'Compute is bought in blocks', h:['Compute is contracted 12–18 months ahead; demand above that is bought short term at a significantly higher cost.', 'Short-term compute was $5.0B of $9.9B in 3Q26 (9M26: $6.5B).', 'That is why revenue per $1 of compute fell in 3Q26 vs 2Q26.'], s:'Contracted 12–18 months ahead; overflow bought short term, at a premium',
    b:`<div class="srow" id="cost-k" style="margin-bottom:18px"></div><div id="cost-x"></div>`,
    n: src('quarterly P&L p.176', 'compute trends p.178', 'financial model p.151–153') })}
  `,
  init(){
    if(typeof CONSENSUS !== 'undefined'){
      const K = CONSENSUS, cols = ['FY25', '9M26'].concat(K.years);
      const rep = k => [IS.A[k][2] / IS.A.rev[2] * 100, IS.N[k][1] / IS.N.rev[1] * 100];
      const row = (label, k) => [label + info(label), ...rep(k).concat(K[k].map((v, i) => v / K.rev[i] * 100)).map(v => pct(v))];
      $('#cost-e').innerHTML = table(['% of revenue', ...cols], [
        ['Revenue', ...[IS.A.rev[2], IS.N.rev[1], ...K.rev].map(v => bn(v))],
        row('Compute & infrastructure', 'compute'), row('Personnel', 'people'), row('Sales, marketing & partners', 'smp'),
        row('Other operating & admin', 'other'), row('Bartz settlement', 'bartz'), row('GAAP operating margin', 'oi') ], new Set([3, 4]));
    }
    let lens = 'fun', unit = 'pct', p = 'Q', blk = null;
    const draw = () => {
      const pp = p === 'Q' && lens === 'fun' ? 'H' : p;
      const lines = lens === 'nat' ? NAT : FUN;
      const get = k => lens === 'nat' ? isLine(k, pp) : FUNC[pp][k];
      const rev = lens === 'nat' ? isLine('rev', pp) : FUNC[pp].rev;
      const ser = lines.map(([k, l, c]) => ({ key:k, label:l, color:c, data: unit === 'pct' ? ratio(get(k), rev) : get(k) }))
                       .filter(s => s.data.some(x => x));
      if(unit === 'usd') ser.push({ key:'rev', label:'Revenue', color:C.navy || '#1E2733', type:'line', data:rev, skipTotal:true });
      else ser.push({ key:'ref', label:'Revenue = 100%', color:C.pos, type:'line', dash:true, data:rev.map(() => 100), skipTotal:true });
      const f = unit === 'pct' ? (x => pct(x)) : (x => bn(x));
      const big = unit === 'pct' && pp === 'A';
      if(blk) blk.chart.destroy();
      blk = chartBlock($('#cost-c'), { labels:PER[pp], stacked:true, total:true, transpose:true, fmt:f, seriesHead: unit === 'pct' ? '% of revenue' : '$',
        series:ser, extra: c => { rightAxes(false)(c); if(big) c.options.scales.y.max = 400; },
        tableNote: big ? 'FY23–FY24 costs were 6–14× revenue; the chart is capped at 400% — the table has the full values.' : '' });
    };
    pills('#cost-l', x => { lens = x; draw(); });
    pills('#cost-u', x => { unit = x; draw(); });
    pills('#cost-p', x => { p = x; draw(); });
    draw();

    let mp = 'H', mblk = null;
    const drawM = () => {
      const F = FUNC[mp], rev = F.rev, oi = isLine('oi', mp);
      if(mblk) mblk.chart.destroy();
      mblk = chartBlock($('#cost-m'), { labels:PER[mp], type:'line', transpose:true, fmt:x => pct(x), seriesHead:'% of revenue',
        series:[ { key:'gm', label:'Gross margin', color:C.conn, type:'line', data: rev.map((r, i) => (1 - F.cor[i] / r) * 100) },
                 { key:'rd', label:'R&D as % of revenue', color:C.deep, type:'line', dash:true, data: ratio(F.rnd, rev) },
                 { key:'om', label:'GAAP operating margin', color:C.neg, type:'line', data: ratio(oi, rev) } ],
        extra: c => { rightAxes(false)(c); if(mp === 'A'){ c.options.scales.y.min = -300; c.options.scales.y.max = 300; } },
        tableNote: mp === 'A' ? 'FY23–FY24 sit partly off the chart (axis −300% to +300%); the table has them.' : '' });
    };
    pills('#cost-mp', x => { mp = x; drawM(); });
    drawM();

    const q = IS.Q, i = q.rev.length - 1;
    $('#cost-k').innerHTML = [
      tile('Compute · 3Q26', bn(q.compute[i]), pct(q.compute[i] / q.rev[i] * 100) + ' of revenue (2Q26: ' + pct(q.compute[i-1] / q.rev[i-1] * 100) + ')'),
      tile(tip('Short-term compute', 'Capacity bought outside the multi-year contracts when demand exceeds them. The company says it costs significantly more.') + ' · 3Q26', bn(SHORT_COMPUTE['3Q26']), 'Of ' + bn(q.compute[i]) + ' · 9M26: ' + bn(SHORT_COMPUTE['9M26'])),
      tile('Revenue per $1 of compute', '$' + num(q.rev[i] / q.compute[i], 2), '2Q26 $' + num(q.rev[i-1] / q.compute[i-1], 2) + ' · 1Q25 $' + num(q.rev[0] / q.compute[0], 2)),
      tile('Compute growth vs revenue · 3Q26 YoY', '+' + num((q.compute[i] / q.compute[i-4] - 1) * 100) + '%', 'Revenue +' + num((q.rev[i] / q.rev[i-4] - 1) * 100) + '%')
    ].join('');
    chartBlock($('#cost-x'), { labels:PER.Q, transpose:true, fmt:x => bn(x), seriesHead:'$',
      series:[ { key:'c', label:'Compute & infrastructure', color:C.deep, data:q.compute },
               { key:'r', label:'Revenue', color:C.conn, data:q.rev },
               { key:'e', label:'Revenue per $1 of compute', color:C.pos, type:'line', axis:'y2', fmt:x => '$' + num(x, 2), data:q.rev.map((r, k) => r / q.compute[k]) } ],
      extra: c => { rightAxes(false)(c); c.options.scales.y2 = { position:'right', weight:1, grid:{display:false}, ticks:{ callback:v => '$' + num(v, 1) } }; } });
  }
});
