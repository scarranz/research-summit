/* Who is who — the same few companies sell Anthropic compute, fund it, and sell its models */
registerView({ id:'who',
  html: `
  <div class="srow" id="who-k"></div>

  ${sec({ t:'Compute committed, by partner', h:['The largest: Broadcom ($161.2B of leases), Google ($121.3B+), SpaceXAI (up to $120.5B) and Amazon ($110B+).', 'AMD and the extra Google TPUs have no fixed amount, so they are not in the chart.', 'SpaceXAI can be cancelled on 90 days notice after its initial periods (Jan and Mar 2027).'], s:'Fixed or "up to" dollars; AMD and the extra Google TPUs have no fixed amount',
    b:`<div id="who-c"></div>`,
    n: src('compute arrangements p.190–192') })}

  ${sec({ t:'Every role each partner plays', h:['Amazon, Google and Microsoft sell Anthropic compute, invest in it and sell Claude.', 'NVIDIA buys $10.0B in the private placement; no direct compute contract is disclosed.', 'The company lists these overlapping roles as a conflict-of-interest risk.'], s:'Supplier · funder · sales channel',
    b:`<div class="tw" id="who-t"></div>`,
    n: src('compute arrangements p.190–192', 'NPAs p.183–188 & p.404', 'AMD put p.392', 'private placement p.1', 'cloud platforms p.226', 'revenue via clouds p.73') + '. ' +
       tip('NPA', 'Note purchase agreement: a partner\'s commitment to lend (convertible notes) or buy stock when Anthropic asks, subject to conditions.') + ' · ' +
       tip('PIK', 'Payment in kind: interest is added to the debt instead of paid in cash.') })}
  `,
  init(){
    const P = PARTNERS;
    const sp = P.find(p => p.name === 'SpaceXAI'), q = IS.Q, i = q.compute.length - 1;
    $('#who-k').innerHTML = [
      tile('Revenue sold through clouds · 9M26', CSP_PCT['9M26'] + '%', 'FY25 ' + CSP_PCT.FY25 + '% · FY24 ' + CSP_PCT.FY24 + '%'),
      tile('Private placement at IPO', bn(PP.total), PP.buyers.length + ' buyers: ' + PP.buyers.join(', ')),
      tile('SpaceXAI at full capacity', '~$3.1B / month', 'All of Anthropic\'s compute in 3Q26: ' + bn(q.compute[i] / 3) + ' / month')
    ].join('');

    const fx = P.filter(p => p.compute).sort((a, b) => b.compute - a.compute);
    chartBlock($('#who-c'), { labels:fx.map(p => p.name), transpose:true, fmt:x => bn(x), seriesHead:'$',
      series:[ { key:'c', label:'Compute committed', color:C.deep, data:fx.map(p => p.compute) } ], extra: rightAxes(false) });

    const strip = t => t ? t.replace(/\s*\(L[\d–-]+[^)]*\)/g, '').replace(/,?\s*L\d+ p\.\d+/g, '').replace(/\s*\(\s*\)/g, '').replace(/;\s*$/, '') : '—';
    const amt = p => p.compute ? bn(p.compute) + (p.unfixed ? ' + ' + bn(p.unfixed[0], 0) + (p.unfixed[1] ? '–' + bn(p.unfixed[1], 0).slice(1) : '+') + ' unfixed' : '')
                               : p.unfixed ? '>' + bn(p.unfixed[0], 0) + ' (no fixed $)' : '—';
    const W = 'text-align:left;white-space:normal;vertical-align:top';
    $('#who-t').innerHTML = `<table class="pl" style="table-layout:fixed;width:100%"><colgroup><col style="width:12%"><col style="width:34%"><col style="width:34%"><col style="width:20%"></colgroup><thead><tr><th>Partner</th><th style="${W}">Sells Anthropic compute</th><th style="${W}">Funds Anthropic</th><th style="${W}">Sells Claude</th></tr></thead><tbody>` +
      P.map(p => `<tr><td><b>${p.name}</b></td><td style="${W}">${amt(p)}<div style="color:var(--mu);font-size:11px">${strip(p.basis)}</div></td>` +
        `<td style="${W}">${strip(p.funding)}</td><td style="${W}">${strip(p.sells)}</td></tr>`).join('') + '</tbody></table>';
  }
});
