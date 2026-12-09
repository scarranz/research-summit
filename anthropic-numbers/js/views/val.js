/* What $83 implies — arithmetic on reported numbers only. No forecasts, no peer multiples. */
registerView({ id:'val',
  html: `
  <div class="srow" id="val-k"></div>

  ${sec({ t:'Multiples at $83', h:['At $83, enterprise value is about $1.27T: about 36× LTM revenue.', 'On 3Q26 revenue × 4 the multiple is about 19×.', 'Our arithmetic on reported numbers; no forecast.'], s:'Our arithmetic on reported numbers. No forecasts',
    ctl:`<div class="ctls">${seg('val-s', 'Shares', [['out','Outstanding'],['fd','Fully diluted']], 'fd')}</div>`,
    b:`<div id="val-c"></div>`,
    n: src('share table p.37', 'capitalization p.143', 'quarterly P&L p.176', 'opex by function p.401') + ' + earlier prospectus (6M). ' +
       tip('EV', 'Enterprise value: market value of the shares less cash and short-term investments after the IPO ($232.4B, as adjusted). The Amazon rollover notes are counted as shares in "fully diluted", not as debt.') + ' · ' +
       tip('×4', 'One quarter annualized. Arithmetic, not a forecast.') })}

  ${sec({ t:'Revenue the price needs, at a given multiple', h:['At 30× revenue, today\'s run-rate already covers the price.', 'At 10×, the price needs about $127B of revenue, about 1.9× the 3Q26 run-rate.', 'The multiples are reference points, not a view.'], s:'EV ÷ multiple, against what Anthropic books today',
    b:`<div class="tw" id="val-t"></div>`,
    n: 'Our arithmetic. EV on fully diluted shares. The multiples are reference points, not a view.' })}
  `,
  init(){
    const S = SHARES, px = CAP.ipo_price, cash = PF.cash_sti[2];
    const sh = { out:S.outstanding_A + S.outstanding_N_ex_pbf + S.public_benefit_fund, fd:S.fully_diluted_total };
    const q = IS.Q, i = q.rev.length - 1, h = FUNC.H, j = h.rev.length - 1;
    const base = [ ['LTM revenue', IS.A.rev[3]], ['3Q26 revenue ×4', q.rev[i] * 4], ['3Q26 gross profit ×4', (h.rev[j] - h.cor[j]) * 4] ];
    const ev = k => sh[k] * px / 1e6 - cash;   /* $M */
    const tr = m => '$' + num(m / 1e6, 2) + 'T';
    $('#val-k').innerHTML = [
      tile('Market value · fully diluted', tr(sh.fd * px / 1e6), 'Outstanding: ' + tr(sh.out * px / 1e6)),
      tile(tip('EV', 'Fully diluted market value less post-IPO cash and short-term investments.') + ' · fully diluted', tr(ev('fd')), 'Less ' + bn(cash) + ' cash after IPO'),
      tile('EV / LTM revenue', num(ev('fd') / IS.A.rev[3], 0) + '×', '3Q26 ×4: ' + num(ev('fd') / (q.rev[i] * 4), 0) + '×'),
      tile('Commitments vs EV', num(COMMIT.aggregate_total / ev('fd') * 100) + '%', bn(COMMIT.aggregate_total) + ' signed')
    ].join('');

    let s = 'fd', blk = null;
    const draw = () => {
      if(blk) blk.chart.destroy();
      blk = chartBlock($('#val-c'), { labels:base.map(b => b[0]), transpose:true, fmt:x => num(x, 1) + '×', seriesHead:'EV ÷',
        series:[ { key:'m', label:'EV multiple', color:C.deep, data:base.map(b => ev(s) / b[1]) } ],
        extra: c => { rightAxes(false)(c); c.options.scales.y.ticks.callback = v => v + '×'; } });
    };
    pills('#val-s', x => { s = x; draw(); });
    draw();

    const E = ev('fd'), rr = q.rev[i] * 4;
    $('#val-t').innerHTML = table(['EV / revenue', 'Revenue needed', 'vs 3Q26 ×4 (' + bn(rr) + ')'],
      [30, 20, 15, 10].map(m => [m + '×', bn(E / m), num(E / m / rr, 1) + '×']));
  }
});
