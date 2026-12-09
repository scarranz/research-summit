/* Revenue — the curve, the mix, who pays, what to discount */
const REV_4Q24 = 197;   // 3 months to Dec 31 2024, 424B4 p.79 (needed for LTM Sep-25 → LTM growth)

registerView({ id:'rev',
  html: `
  ${sec({ t:'Revenue', h:['79% of 9M26 revenue is pay-per-use (tokens): it drops as soon as customers use less. Subscriptions are 21%.', 'Quarterly revenue grew about 12× in a year (3Q25 $1.4B → 3Q26 $17.0B).', 'The mix and the US/international split are only disclosed for full years and nine-month periods.'], s:'Toggle the period and the cut',
    ctl:`<div class="ctls">${perSeg('rev-p', ['A','N','Q'], 'Q')}${seg('rev-v', 'Show', [['tot','Total'],['mix','Tokens vs subscriptions'],['geo','US vs international'],['gr','Growth']], 'tot')}</div>`,
    b:`<div id="rev-c"></div>`,
    n: src('quarterly P&L p.176', 'revenue by type and region p.387', 'Q4 2024 revenue p.79') + '. Mix and region are not disclosed by quarter.' })}

  ${sec({ t:'Who pays', h:['11,900+ customers spend over $100K a year (950 a year earlier); last year\'s customers now spend ~9× more (NRR ~900%).', 'No customer is above 10% of revenue; 44% of revenue is billed through AWS, Google Cloud or Azure.', 'Contracted revenue not yet recognized (RPO) is $13.8B, less than one quarter of sales: little revenue is locked in.'], b:`<div class="srow" id="rev-k" style="grid-template-columns:repeat(3,1fr)"></div>`,
    n: src('customers & NRR p.152', 'top customers p.72', 'cloud marketplaces p.73', 'RPO p.387') })}

  ${sec({ t:'What to discount', h:['Price cuts took $600M off 3Q26 revenue; usage grew more than enough to offset it.', '5–7% of 9M26 revenue came from customers breaking the usage policy; the company expects that share to decline after tighter enforcement in Aug–Sep 2026.', 'Over 80% of 3Q26 revenue came from model versions released in the prior six months: revenue depends on keeping new models coming.'], b:`<div class="so" id="rev-w"></div>`,
    n: src('price changes p.178', 'policy violations p.162', 'model releases p.160') })}
  `,
  init(){
    let p = 'Q', v = 'tot', blk = null;
    const yoyA = () => { const r = IS.A.rev; return [null, (r[1]/r[0]-1)*100, (r[2]/r[1]-1)*100, (r[3]/(REV_4Q24 + IS.N.rev[0])-1)*100]; };
    const cfg = () => {
      const L = PER[p];
      if(v === 'mix') return { labels:L, stacked:true, total:true, transpose:true, growthRows: p === 'N', fmt:x => bn(x), seriesHead:'$',
        series:[ { key:'c', label:'Tokens (pay per use)', color:C.conn, data:REV[p].consumption },
                 { key:'s', label:'Subscriptions (flat fee)', color:C.space, data:REV[p].subscription } ] };
      if(v === 'geo') return { labels:L, stacked:true, total:true, transpose:true, growthRows: p === 'N', fmt:x => bn(x), seriesHead:'$',
        series:[ { key:'us', label:'United States', color:C.deep, data:REV[p].us },
                 { key:'in', label:'International', color:C.sky, data:REV[p].international } ] };
      if(v === 'gr'){
        if(p === 'A') return { labels:L, transpose:true, fmt:x => pct(x), series:[ { key:'y', label:'YoY growth', color:C.conn, data:yoyA() } ],
          tableNote:'LTM growth = LTM Sep-26 vs LTM Sep-25 (Q4 2024 $197M + 9M25).' };
        if(p === 'N') return { labels:L, transpose:true, fmt:x => pct(x), series:[ { key:'y', label:'YoY growth', color:C.conn, data:[null, (IS.N.rev[1]/IS.N.rev[0]-1)*100] } ] };
        const r = IS.Q.rev;
        return { labels:L, transpose:true, fmt:x => pct(x), type:'line',
          series:[ { key:'q', label:'QoQ growth', color:C.conn, type:'line', data:r.map((x,i) => i ? (x/r[i-1]-1)*100 : null) },
                   { key:'y', label:'YoY growth', color:C.steel, type:'line', dash:true, data:r.map((x,i) => i > 3 ? (x/r[i-4]-1)*100 : null) } ] };
      }
      return { labels:L, transpose:true, growthRows: p === 'N', fmt:x => bn(x), seriesHead:'$', series:[ { key:'r', label:'Revenue', color:C.conn, data:IS[p].rev } ] };
    };
    const draw = () => {
      $$('#rev-v .fb').forEach(b => b.disabled = p === 'Q' && (b.dataset.v === 'mix' || b.dataset.v === 'geo'));
      if(p === 'Q' && (v === 'mix' || v === 'geo')){ v = 'tot'; $$('#rev-v .fb').forEach(b => b.classList.toggle('active', b.dataset.v === 'tot')); }
      if(blk) blk.chart.destroy();
      const c = cfg(); c.extra = rightAxes(false); blk = chartBlock($('#rev-c'), c);
    };
    pills('#rev-p', x => { p = x; draw(); });
    pills('#rev-v', x => { v = x; draw(); });
    draw();

    const K = KPI, c = K.customers_100k_ttm;
    $('#rev-k').innerHTML = [
      tile('Customers > $100K', num(c['Sep-26']) + '+', 'From ' + num(c['Sep-25']) + ' a year earlier · ' + tip('TTM', 'Trailing twelve months of revenue per customer.')),
      tile('Customers > $1M', num(K.customers_1m_ttm_sep26) + '+', '~' + K.customers_10m_ttm_sep26 + ' above $10M'),
      tile(tip('NRR', 'Net revenue retention: what last year\'s customers spend now vs a year ago. 900% = 9× more.'), '~' + K.nrr_sep26_pct + '%', 'Sep 30 2026'),
      tile('Top 5 customers', '~' + K.top5_customer_rev_pct_9M26 + '%', 'Of 9M26 revenue · none above 10%'),
      tile(tip('Sold via clouds', 'Billed through AWS, Google Cloud or Azure marketplaces; the cloud collects and keeps a fee (in S&M).'), CSP_PCT['9M26'] + '%', 'FY25 ' + CSP_PCT.FY25 + '% · FY24 ' + CSP_PCT.FY24 + '%'),
      tile(tip('RPO', 'Remaining performance obligations: contracted revenue not yet recognized.'), bn(K.rpo_sep26), K.rpo_12m_pct + '% within 12 months')
    ].join('');

    const n9 = IS.N.rev[1], pv = K.policy_violating_rev_pct_9M26;
    $('#rev-w').innerHTML = [
      ['Price cuts · 3Q26', bn(K.price_cut_impact['3Q26']), 'From new model versions and discounts; 4Q25: ' + bn(K.price_cut_impact['4Q25'], 2), C.neg],
      ['Policy violators · 9M26', pv[0] + '–' + pv[1] + '%', '≈ ' + bn(n9 * pv[0] / 100) + '–' + bn(n9 * pv[1] / 100).slice(1) + ' expected not to recur', C.neg],
      ['New models', '>80%', 'Of 3Q26 revenue from versions released in the prior six months', C.steel]
    ].map(([k, v2, d, col]) => `<div class="i" style="--c:${col}"><div class="k">${k}</div><div class="v">${v2}</div><div class="d">${d}</div></div>`).join('');
  }
});
