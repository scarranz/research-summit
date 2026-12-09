/* Shares & dilution — from 13.2B outstanding to 18.1B fully diluted, what's not in any count, and stock comp */
registerView({ id:'dil',
  html: `
  <div class="srow" id="dil-k"></div>

  ${sec({ t:'From outstanding to fully diluted', h:['13.2B shares outstanding after the IPO; 18.1B fully diluted (+37%).', 'At $83, the fully diluted market value is about $1.5T.', 'The IPO also triggers a $14.7B stock comp charge in 4Q26 for RSUs that vest at listing.'], s:'Every share that exists or is owed as of the IPO',
    ctl:`<div class="ctls">${seg('dil-u', 'Show', [['sh','Shares'],['usd','$ at $83']], 'sh')}</div>`,
    b: bridgeBox('dil-b'),
    n: src('capitalization and share table p.34–37', 'shares outstanding p.133') + '. ' +
       tip('Public Benefit Fund', 'Shares given to Anthropic\'s own charity subsidiary (5% of fully diluted at Jun-26). Legally outstanding; not outstanding in the accounts.') + ' · ' +
       tip('Amazon rollover notes', 'Amazon notes beyond its ownership cap: they stay as notes after the IPO and convert later. Not in the 13.2B.') + ' · ' +
       tip('Options (net)', 'Treasury method: 1.77B options at a $2.91 average strike, less shares bought back with the $5.2B exercise cash at $83.') })}

  ${sec({ t:'Not in any count: the Public Benefit framework', h:['The board can issue up to 2% more shares to the Public Benefit Fund each time the price rises 50% above the last milestone.', 'These shares are not in any share count today.', 'Three milestones would add about 6% to the fully diluted count.'], s:'Up to +2% of shares each time the price holds 50% above the last milestone',
    b:`<div class="tw" id="dil-p"></div>`,
    n: src('public benefit issuances p.25 & p.161') + '. Board discretion. A milestone needs the close above the threshold on 90 of the last 120 trading days. Our arithmetic; base = shares + options + RSUs + convertibles + fund shares (≈ fully diluted).' })}

  ${sec({ t:'Stock comp', h:['Stock comp was 71% of revenue in FY23 and 50% in FY24; 6% in 3Q26.', 'Paid in shares: no cash leaves, but the share count grows.', '$24.1B of unvested RSUs are still to be expensed over about two years, on top of the $14.7B at the IPO.'], s:'Paid in shares, so it costs dilution rather than cash',
    ctl:`<div class="ctls">${perSeg('dil-sp', ['A','N','Q'], 'A')}</div>`,
    b:`<div id="dil-s"></div>`,
    n: src('stock comp p.176', 'RSU settlement p.35 & p.194', 'unrecognized stock comp p.40') })}
  `,
  init(){
    const S = SHARES, B = 1e9, px = CAP.ipo_price;
    const out = S.outstanding_A + S.outstanding_N_ex_pbf + S.public_benefit_fund, fd = S.fully_diluted_total;
    $('#dil-k'). innerHTML = [
      tile('Outstanding after IPO', num(out / B, 2) + 'B', 'incl. ' + num((S.of_which_ipo_primary + S.of_which_private_placement) / B, 2) + 'B new (IPO + private placement)'),
      tile('Fully diluted', num(fd / B, 2) + 'B', '+' + num((fd / out - 1) * 100) + '% vs outstanding'),
      tile('At $83', '$' + num(out * px / 1e12, 2) + 'T', tip('Fully diluted', 'Our arithmetic: fully diluted shares × $83. Option exercise cash already netted.') + ': $' + num(fd * px / 1e12, 2) + 'T'),
      tile(tip('Stock comp still to expense', 'Unvested RSUs as of Sep 30 2026, expensed over ~2 years. Plus $2.1B on other awards.'), bn(KPI.unrecognized_sbc_rsu), '+ ' + bn(KPI.rsu_settlement_sbc_at_ipo) + ' expensed at the IPO (4Q26)')
    ].join('');

    const steps = [ ['o', 'Outstanding (ex fund)', C.si, 1], ['pbf', 'Public Benefit Fund', C.space], ['amz', 'Amazon rollover notes', C.neg],
                    ['don', 'Donation matching', C.space], ['opt', 'Options (net)', C.sky], ['rsu', 'Unvested RSUs', C.sky],
                    ['acq', 'Acquisitions', C.grey], ['fd', 'Fully diluted', C.deep, 1] ];
    const sh = { o:S.outstanding_A + S.outstanding_N_ex_pbf, pbf:S.public_benefit_fund, amz:S.amazon_rollover_notes, don:S.donation_matching,
                 opt:S.options_net_tsm, rsu:S.rsus, acq:S.acquisitions, fd };
    let u = 'sh', ch = null;
    const draw = () => {
      const k = u === 'sh' ? 1e6 : 1e6 / px;  /* bridge works in millions: of shares, or of $ */
      const v = Object.fromEntries(Object.entries(sh).map(([a, b]) => [a, b / k]));
      const f = u === 'sh' ? { tip: x => num(x / 1000, 2) + 'B shares', axis: x => num(x / 1000, 0) + 'B', cell: x => num(x) }
                           : { tip: x => bn(x), axis: x => bn(x, 0), cell: x => num(x) };
      ch = bridge('dil-b', steps, v, u === 'sh' ? 'Shares (M)' : '$M at $83', ch, f);
    };
    pills('#dil-u', x => { u = x; draw(); });
    draw();

    let base = fd, cum = 0;
    const rows = [1, 2, 3].map(n => { const add = base * S.pbf_step_pct / 100; base += add; cum += add;
      return [ '$' + num(px * Math.pow(1 + S.pbf_step_price_gain_pct / 100, n), 2), '+' + num(add / 1e6) + 'M', '+' + num(cum / fd * 100, 1) + '%' ]; });
    $('#dil-p').innerHTML = table(['Milestone price', 'Max new shares', 'Cumulative vs fully diluted'], rows);

    let sp = 'A', blk = null;
    const drawS = () => {
      if(blk) blk.chart.destroy();
      const s = sbcLine(sp), rev = isLine('rev', sp);
      blk = chartBlock($('#dil-s'), { labels:PER[sp], transpose:true, fmt:x => bn(x), seriesHead:'$',
        series:[ { key:'s', label:'Stock comp', color:C.sky, data:s },
                 { key:'c', label:'Donation matching (shares)', color:C.space, data:charLine(sp) },
                 { key:'p', label:'Stock comp as % of revenue', color:C.neg, type:'line', axis:'y2', fmt:x => pct(x), data:ratio(s, rev) } ],
        extra: c => { rightAxes(true)(c); if(sp === 'A') c.options.scales.y2.max = 100; },
        tableNote: sp === 'A' ? 'FY24 stock comp was 50% of revenue, FY23 71%; the % axis is capped at 100%.' : '' });
    };
    pills('#dil-sp', x => { sp = x; drawS(); });
    drawS();
  }
});
