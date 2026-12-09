/* Cash flow — where the cash came from, and why a $104B net loss is +$6.6B of operating cash */
registerView({ id:'cash',
  html: `
  <div class="srow" id="cash-k"></div>

  ${sec({ t:'Where the cash came from', h:['Operations generated $6.6B of cash in 9M26, after using cash every year through 2025.', 'Most of the cash on hand came from investors (preferred stock, notes), not from operations.', 'The company expects significant net cash use for the foreseeable future as it pays upfront for its own infrastructure.'], s:'Operations started paying in 2026; the war chest is investor money',
    ctl:`<div class="ctls">${perSeg('cash-p', ['A','N'], 'A')}</div>`,
    b:`<div id="cash-c"></div>`,
    n: src('statements of cash flows p.373–374') + '. Quarterly cash flow is not disclosed; the earlier prospectus\'s six-month statement is not in our sources yet.' })}

  ${sec({ t:'From net loss to operating cash', h:['A −$104B net loss became +$6.6B of operating cash in 9M26.', 'Added back because none is cash: the Amazon notes revaluation, stock comp ($3.3B) and donations in shares ($2.1B).', 'Treating stock comp and donations as if paid in cash, 9M26 free cash flow would be −$1.7B (our arithmetic).'], s:'Almost all of the loss is non-cash',
    ctl:`<div class="ctls">${perSeg('cash-bp', ['A','N'], 'N', 'View')}<div><span class="ctl-l">Period</span><select id="cash-bs" class="fbg" style="padding:6px 10px;font:600 12px Inter"></select></div></div>`,
    b: bridgeBox('cash-b'),
    n: src('statements of cash flows p.373') + '. ' + tip('Working capital', 'Receivables, prepaid, payables and accrued (incl. amounts owed to cloud partners), lease liabilities, deferred revenue.') + ' · ' +
       tip('Partner financing marks', 'Fair-value change of the commitments to sell preferred stock to Google and Amazon and of AMD\'s purchase commitment.') })}
  `,
  init(){
    const cf = p => CF[p], N = CF.N, j = 1;
    const out = p => add(cf(p).capex, cf(p).lease_prepayments, cf(p).finance_lease_principal);
    const raised = p => add(cf(p).preferred_issuance, cf(p).conv_notes_issued_cash, cf(p).common_issuance, cf(p).safes_issued, cf(p).buybacks);
    const parked = p => add(cf(p).sti_purchases, cf(p).sti_sales_maturities);
    const q3 = (BS.cash[3] + BS.st_investments[3] + BS.restricted_cash[3]) - (BS.cash[2] + BS.st_investments[2] + BS.restricted_cash[2]);
    $('#cash-k').innerHTML = [
      tile('Operating cash flow · 9M26', '<span class="up">+' + bn(N.cfo[j]) + '</span>', '9M25: ' + bn(N.cfo[0])),
      tile(tip('Less capex & lease prepayments', 'Our arithmetic: operating cash flow less capex, data-center lease prepayments and finance-lease principal. Not a company metric.') + ' · 9M26', bn(N.cfo[j] + out('N')[j]), 'Capex & prepayments: ' + bn(out('N')[j])),
      tile('Raised · 9M26', bn(raised('N')[j]), 'Preferred stock ' + bn(N.preferred_issuance[j])),
      tile('Q3 alone', (q3 >= 0 ? '+' : '') + bn(q3), tip('Cash + ST inv. + restricted', 'Change Jun 30 → Sep 30 2026 from the two balance sheets; no Q3 cash flow statement exists. Payables +$4.0B helped.') + ', Jun→Sep')
    ].join('');

    let p = 'A', blk = null;
    const draw = () => {
      if(blk) blk.chart.destroy();
      blk = chartBlock($('#cash-c'), { labels:PER[p], transpose:true, fmt:x => bn(x), seriesHead:'$',
        series:[ { key:'o', label:'Operating cash flow', color:C.pos, data:cf(p).cfo },
                 { key:'x', label:'Capex & lease prepayments', color:C.steel, data:out(p) },
                 { key:'r', label:'Raised (preferred, notes, common)', color:C.conn, data:raised(p) },
                 { key:'s', label:'Put into ST investments (net)', color:C.grey, data:parked(p) },
                 { key:'n', label:'Net change in cash', color:C.si, type:'line', data:cf(p).net_change_cash } ],
        extra: rightAxes(false) });
    };
    pills('#cash-p', x => { p = x; draw(); });
    draw();

    const steps = [ ['ni','Net loss', C.neg, 1], ['fv','Amazon notes revaluation', C.space], ['fo','Partner financing marks', C.space],
                    ['sbc','Stock comp', C.sky], ['don','Donations in shares', C.sky], ['da','D&A & other', C.grey],
                    ['wc','Working capital', C.steel], ['cfo','Operating cash flow', C.pos, 1] ];
    let bp = 'N', bi = 1, ch = null;
    const fill = () => { $('#cash-bs').innerHTML = PER[bp].map((l, i) => `<option value="${i}"${i === bi ? ' selected' : ''}>${l}</option>`).join(''); };
    const drawB = () => {
      const c = cf(bp), g = k => c[k][bi];
      const v = { ni:g('net_income'), fv:g('fv_notes_deriv_safe'), fo:g('fv_other_fin_instr'), sbc:g('sbc'), don:g('donation_matching'),
                  da:g('d_and_a') + g('other_noncash'), wc:g('chg_ar') + g('chg_prepaid_other') + g('chg_ap_accrued') + g('chg_lease_liab') + g('chg_deferred_rev'), cfo:g('cfo') };
      const gap = v.ni + v.fv + v.fo + v.sbc + v.don + v.da + v.wc - v.cfo;
      if(Math.abs(gap) > 2) console.warn('[cash] bridge does not foot', PER[bp][bi], gap);
      ch = bridge('cash-b', steps, v, PER[bp][bi] + ' ($M)', ch);
    };
    pills('#cash-bp', x => { bp = x; bi = PER[bp].length - 1; fill(); drawB(); });
    $('#cash-bs').onchange = e => { bi = +e.target.value; drawB(); };
    fill(); drawB();
  }
});
