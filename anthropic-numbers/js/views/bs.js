/* Balance sheet — what it owns, what it owes, why equity is negative, and what the IPO changes */
const BSG = {
  own: [ ['Cash', b => b.cash, C.conn], ['Short-term investments', b => b.st_investments, C.sky],
         ['Receivables', b => b.accounts_receivable, C.space],
         ['PP&E + leased data centers', b => add(b.ppe_net, b.op_lease_rou), C.steel],
         ['Other', b => add(b.prepaid_other_ca, b.restricted_cash, b.goodwill, b.other_assets_nc), C.grey] ],
  owe: [ ['Amazon notes (fair value)', b => b.convertible_notes_fv, C.neg], ['Payables & accrued', b => b.ap_accrued_other_cl, C.grey],
         ['Deferred revenue', b => b.deferred_revenue, C.space], ['Lease liabilities', b => add(b.op_lease_liab_cur, b.op_lease_liab_nc), C.steel],
         ['Other liabilities', b => b.other_nc_liab, C.fog], ['Preferred stock', b => b.redeemable_preferred, C.deep],
         ['Equity', b => b.total_equity, C.si] ]
};

registerView({ id:'bs',
  html: `
  <div class="srow" id="bs-k" style="grid-template-columns:repeat(3,1fr)"></div>

  ${sec({ t:'What it owns vs what it owes', h:['Sep-26: $131.8B of cash and short-term investments.', 'The Amazon notes are the largest liability because they are booked at what the shares are worth, not at the $6.2B principal owed.', 'That mark is why equity is negative before the IPO.'], s:'Equity is negative because the Amazon notes are booked at what the shares are worth',
    ctl:`<div class="ctls">${seg('bs-s', 'Show', [['own','Assets'],['owe','Liabilities & equity']], 'owe')}</div>`,
    b:`<div id="bs-c"></div>`,
    n: src('balance sheets p.366', 'accrued detail p.399') + ' · Jun-26: earlier prospectus. Preferred stock sits between liabilities and equity until the IPO converts it.' })}

  ${sec({ t:'Condensed balance sheet', h:['The last column is Q3 alone (Sep less Jun).', 'Payables and accrued rose $4.0B in Q3, which helped cash.', 'Preferred stock sits outside equity until the IPO converts it.'], s:'$ millions · last column = Q3 alone (Sep less Jun)',
    b:`<div class="tw" id="bs-t"></div>`,
    n: src('balance sheets p.366') + ' · Jun-26: earlier prospectus (six months to Jun 30 2026).' })}

  ${sec({ t:'After the IPO', h:['IPO money takes cash and short-term investments to $232.4B.', 'Preferred converts to common and part of the Amazon notes converts: equity becomes +$128.9B.', '$109.7B of Amazon notes stay as a liability and keep moving with the share price.'], s:'Preferred converts to common; part of the Amazon notes converts; IPO cash comes in',
    b:`<div id="bs-p"></div>`,
    n: src('capitalization p.142–143') + '. ' + tip('Pro forma', 'As if the IPO-day conversions had happened on Sep 30 2026: preferred → common, 292.8M Amazon note shares, RSU settlement.') + ' · ' +
       tip('As adjusted', 'Pro forma plus the net IPO proceeds.') + ' · ' +
       tip('Notes left after IPO', 'About 1.55B more shares are still owed to Amazon under the notes and are not in the 13.2B share count. Until they convert, the liability keeps moving with the share price.') })}
  `,
  init(){
    const b = BS, i = 3;
    $('#bs-k').innerHTML = [
      tile('Cash + ST investments · Sep-26', bn(b.cash[i] + b.st_investments[i]), 'Dec-25: ' + bn(b.cash[1] + b.st_investments[1])),
      tile(tip('Amazon notes', 'Amazon lent cash in notes that convert into Anthropic shares at a fixed price ($2.09 and $5.05). On the balance sheet they are worth what those shares are worth.') + ' · Sep-26', bn(b.convertible_notes_fv[i]), 'Principal owed: ' + bn(BSD.convertible_principal_outstanding[i])),
      tile('Total equity · Sep-26', bn(b.total_equity[i]), 'After IPO: <span class="up">+' + bn(PF.total_equity[2]) + '</span>')
    ].join('');

    let s = 'owe', blk = null;
    const draw = () => {
      if(blk) blk.chart.destroy();
      blk = chartBlock($('#bs-c'), { labels:b.dates, stacked:true, total: s === 'own', transpose:true, fmt:x => bn(x), seriesHead:'$',
        series: BSG[s].map(([l, f, c], k) => ({ key:'s' + k, label:l, color:c, data:f(b) })),
        extra: rightAxes(false) });
    };
    pills('#bs-s', x => { s = x; draw(); });
    draw();

    const R = [ ['Cash', b.cash], ['Short-term investments', b.st_investments], ['Receivables', b.accounts_receivable],
      ['PP&E + leased data centers', add(b.ppe_net, b.op_lease_rou)], ['Other assets', add(b.prepaid_other_ca, b.restricted_cash, b.goodwill, b.other_assets_nc)],
      ['Total assets', b.total_assets, 'm'],
      ['Amazon notes (fair value)', b.convertible_notes_fv], ['Payables & accrued', b.ap_accrued_other_cl], ['Deferred revenue', b.deferred_revenue],
      ['Lease liabilities', add(b.op_lease_liab_cur, b.op_lease_liab_nc)], ['Other liabilities', b.other_nc_liab], ['Total liabilities', b.total_liabilities, 'm'],
      ['Preferred stock', b.redeemable_preferred, 'm'],
      ['Accumulated deficit', b.accumulated_deficit], ['Paid-in capital & other', b.total_equity.map((e, k) => e - b.accumulated_deficit[k])], ['Total equity', b.total_equity, 'm'] ];
    const c = v => v == null ? '—' : v < 0 ? `<span class="neg">${num(v)}</span>` : num(v);
    $('#bs-t').innerHTML = `<table class="pl"><thead><tr><th>$ millions</th>${b.dates.map(d => `<th>${d}</th>`).join('')}<th>Q3 change</th></tr></thead><tbody>` +
      R.map(([l, a, k]) => `<tr class="${k || 'l'}"><td>${l}</td>${a.map(v => `<td>${c(v)}</td>`).join('')}<td>${c(a[3] - a[2])}</td></tr>`).join('') + '</tbody></table>';

    chartBlock($('#bs-p'), { labels:PF.cols, transpose:true, fmt:x => bn(x), seriesHead:'$',
      series:[ { key:'c', label:'Cash + ST investments', color:C.conn, data:PF.cash_sti },
               { key:'n', label:'Amazon notes', color:C.neg, data:PF.convertible_notes },
               { key:'p', label:'Preferred stock', color:C.deep, data:PF.redeemable_preferred },
               { key:'e', label:'Total equity', color:C.si, data:PF.total_equity } ],
      extra: rightAxes(false) });
  }
});
