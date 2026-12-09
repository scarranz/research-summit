/* Commitments — what the $900.9B is, when it falls due, how firm it is */
registerView({ id:'com',
  html: `
  <div class="srow" id="com-k"></div>

  ${sec({ t:'Who it is with', h:['Anthropic cannot exit the Google, Amazon, Microsoft or Broadcom contracts.', 'SpaceXAI and most of Lambda can be terminated; Nscale pays as delivered.', '$186.2B of the $900.9B is terminable or contingent, with no breakdown by supplier.'], s:'Contracts the prospectus names. They do not add up to $900.9B: the rest is not itemized',
    b:`<div class="tw" id="com-cp"></div>`,
    n: src('commitments p.189–190') + '. ' + tip('Terminable or contingent', 'The company does not say how much of the $186.2B belongs to each supplier.') + ': $186.2B of the total, no breakdown by supplier.' })}

  ${sec({ t:'What the $900.9B is', h:['Only $320B has a year-by-year schedule; $451.2B are leases signed but not yet started.', '$451.6B falls before 2031; nearly all the rest between 2031 and 2045.', 'Of the $70.7B due in the next 12 months, only $4.2B can be cancelled or depends on the supplier.'], s:'Only $320B has a year-by-year schedule; the rest is leases not started and contracts signed after Sep 30',
    b:`<div id="com-a"></div>`,
    n: src('commitments p.189–190') + '. ' + tip('Leases not commenced', 'Data-center and equipment leases signed but not yet started: no asset or liability on the balance sheet until the capacity is delivered.') + ' · ' +
       tip('Short-term', 'Compute commitments under one year, not in the contractual table.') })}

  ${sec({ t:'When the $320B table falls due', h:['From 2028, each year\'s payments in this table exceed LTM revenue ($35.3B).', 'The table excludes leases not yet started and contracts signed after Sep 30, so the real yearly amounts are higher.', 'LTM revenue is shown for scale only, not as a forecast.'], s:'Against what the company earns today',
    ctl:`<div class="ctls">${seg('com-u', 'Show', [['type','By type'],['tot','Total vs revenue']], 'tot')}</div>`,
    b:`<div id="com-y"></div>`,
    n: src('contractual obligations p.189–190', 'statements of operations p.368') + '. 2026 = Oct–Dec only. LTM revenue = Oct 2025 – Sep 2026, shown for scale (not a forecast).' })}
  `,
  init(){
    const M = COMMIT, T = M.table_by_year, rev = IS.A.rev[3];
    $('#com-k').innerHTML = [
      tile('Due in the next 12 months', bn(M.due_next_12m), 'Oct-26 – Sep-27 · LTM revenue ' + bn(rev)),
      tile(tip('Terminable or contingent', 'Part of the $900.9B the company can cancel, or that depends on the supplier delivering or getting financed.'), bn(M.terminable_or_contingent), 'of ' + bn(M.aggregate_total)),
      tile(tip('Outside the total', 'Signed arrangements with no fixed dollar amount; this range is the company estimate. Two are described: extra Google TPUs ($125–150B) and AMD (>$20B).'), '$' + M.unfixed_dollar_range[0] / 1000 + '–' + M.unfixed_dollar_range[1] / 1000 + 'B', 'Company estimate · no fixed $'),
      tile('Cash to meet it · Sep-26', bn(CAP.liquidity_sep26.cash + CAP.liquidity_sep26.sti), '+ ' + bn(CAP.net_proceeds) + ' IPO · ' + bn(CAP.liquidity_sep26.revolver_avail) + ' revolver')
    ].join('');

    const P = M.counterparties;
    $('#com-cp').innerHTML = table(['Counterparty', 'What Anthropic gets', 'Amount', 'Term', 'Can Anthropic exit?'], [
      ['Google', 'TPUs (Google chips) in Google Cloud', 'At least ' + bn(P['Google CSP']), 'To 2033', 'No'],
      ['Amazon', 'Trainium (Amazon chips) in AWS', 'At least ' + bn(P['Amazon'], 0), 'To 2036', 'No'],
      ['Microsoft', 'Capacity in Azure', '$47.2–49.2B', 'Nov-2026 – Jun-2033', 'No'],
      ['Broadcom', 'Equipment leases, five years', bn(P['Broadcom leases (rent ex-int)']), 'Five years per lease', 'No (Broadcom can, if Anthropic defaults)'],
      ['SpaceXAI', 'NVIDIA GPUs', 'Up to ' + bn(P['SpaceXAI (up to)']), 'To 2029', 'Yes, either party, 90 days notice, after initial periods (Jan and Mar 2027)'],
      ['Lambda', 'Compute capacity', bn(P['Lambda']), '—', '$34.9B terminable today'],
      ['Nscale', 'Compute capacity', 'Up to ' + bn(P['Nscale (up to)']), '—', 'Pays as delivered'],
      ['<i>Outside the total</i>', '', '', '', ''],
      ['Google', 'Additional TPUs, form not fixed', '$125–150B', '—', '—'],
      ['AMD', 'GPUs, conditional', 'More than $20B', '—', '—']
    ]);

    const parts = [ ['Contract table', M.table_by_year.total[6]], ['Short-term', M.short_term_commitments], ['Leases not commenced', M.leases_not_commenced],
                    ['Signed after Sep 30', M.post_sep30_commitments], ['Short-term, after Sep 30', M.post_sep30_short_term] ];
    chartBlock($('#com-a'), { labels:parts.map(p => p[0]), transpose:true, fmt:x => bn(x), seriesHead:'$',
      series:[ { key:'c', label:'Commitment', color:C.steel, data:parts.map(p => p[1]) } ], extra: rightAxes(false) });

    const yrs = T.years.slice(0, 6);
    let u = 'tot', blk = null;
    const draw = () => {
      if(blk) blk.chart.destroy();
      const ser = u === 'type'
        ? [ { key:'p', label:'Purchase commitments (compute)', color:C.deep, data:T.purchase_commitments.slice(0, 6) },
            { key:'f', label:'Finance leases', color:C.sky, data:T.finance_leases.slice(0, 6) },
            { key:'o', label:'Operating leases', color:C.space, data:T.operating_leases.slice(0, 6) } ]
        : [ { key:'t', label:'Commitments due', color:C.steel, data:T.total.slice(0, 6) },
            { key:'r', label:'LTM revenue (for scale)', color:C.pos, type:'line', dash:true, data:yrs.map((y, i) => i > 0 && i < 5 ? rev : null), skipTotal:true } ];
      blk = chartBlock($('#com-y'), { labels:yrs, stacked: u === 'type', total: u === 'type', transpose:true, fmt:x => bn(x), seriesHead:'$', series:ser, extra: rightAxes(false) });
    };
    pills('#com-u', x => { u = x; draw(); });
    draw();
  }
});
