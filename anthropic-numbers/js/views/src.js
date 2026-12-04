/* Sources & glossary */
const GLOSS = [
  ['GAAP', 'US accounting rules. Everything here is GAAP: stock comp, donations and non-cash marks stay in.'],
  ['LTM', 'Last twelve months: Oct 2025 – Sep 2026 (4Q25 + 9M26).'],
  ['9M', 'Nine months to September 30.'],
  ['H1 + Q3', 'Six months to June 30, then Q3 alone (= 9M less 6M). Used where Q1 and Q2 are not reported separately.'],
  ['Cost of revenue', 'What it costs to serve customers: mostly compute for running models (inference), plus some staff and overhead.'],
  ['Gross margin', 'Revenue less cost of revenue, as % of revenue.'],
  ['R&D', 'Mostly compute for training models and research, plus researchers.'],
  ['Stock comp (SBC)', 'Pay in shares. No cash leaves; existing holders are diluted.'],
  ['Donation matching', 'Anthropic matches employee pledges to charity with Class N shares; booked as an expense.'],
  ['Bartz settlement', '$1.5B copyright settlement expensed in 3Q25. One-off.'],
  ['Amazon notes', 'Convertible notes ($6.2B principal) that convert into shares at $2.09 and $5.05.'],
  ['Fair value option', 'Normally a convertible note is split in two: a loan at cost plus the conversion right as a derivative at market value. Anthropic chose instead to mark the whole note at market value. So when the share value rises, the note is worth more to Amazon and Anthropic books a loss — non-cash.'],
  ['Partner financing', 'Fair-value marks on the commitments to sell preferred stock to Google and Amazon and on AMD\'s purchase commitment. Non-cash.'],
  ['NPA', 'Note purchase agreement: a partner\'s commitment to lend (convertible notes) or buy stock on request, subject to conditions.'],
  ['PIK', 'Payment in kind: interest is added to the debt instead of paid in cash.'],
  ['Purchased put (AMD)', 'Anthropic can make AMD buy up to $5.0B of its stock if conditions are met.'],
  ['CSP', 'Cloud service provider (Amazon, Google, Microsoft). 44% of 9M26 revenue came through their platforms.'],
  ['NRR', 'Net revenue retention: this year\'s spend by last year\'s customers ÷ their spend last year.'],
  ['RPO', 'Remaining performance obligations: contracted revenue not yet recognized.'],
  ['Short-term compute', 'Capacity bought outside the multi-year contracts when demand exceeds them; costs more.'],
  ['Commitments', 'Minimum payments already signed for compute and data centers. Not on the balance sheet until delivered.'],
  ['Leases not commenced', 'Signed leases whose assets are not delivered yet: no asset or liability booked.'],
  ['Terminable or contingent', 'Commitments Anthropic can cancel, or that depend on the supplier delivering or getting financed.'],
  ['Class N', 'Non-voting common stock with the same economics as Class A. Becomes Class A when sold publicly.'],
  ['Public Benefit Fund', 'Anthropic\'s own subsidiary holding 846.8M Class N shares for its public benefit purpose; up to +2% more at each 50% price milestone.'],
  ['Rollover notes', 'The part of the Amazon notes that cannot convert at the IPO because of Amazon\'s ownership cap: ~1.55B shares, not in the 13.2B.'],
  ['Pro forma / as adjusted', 'As if the IPO-day conversions had happened on Sep 30 2026 / plus the IPO cash.'],
  ['Fully diluted', 'Every share outstanding or owed: options, RSUs, rollover notes, donation matching, the fund.'],
  ['Treasury method', 'Options counted net of the shares the exercise cash could buy back at $83.'],
  ['Private placement', 'Shares sold directly to selected buyers at the IPO price, outside the public offering ($26.0B).'],
  ['EV', 'Enterprise value: market value of the shares less net cash.']
];

registerView({ id:'src',
  html: `
  ${sec({ t:'Sources', b:`<div class="tw" id="src-s"></div>` })}
  ${sec({ t:'Glossary', b:`<div class="tw" id="src-g"></div>` })}
  `,
  init(){
    $('#src-s').innerHTML = table(['Document', 'Used for'], [
      ['Anthropic, PBC — final prospectus (424B4), Dec 2026', 'Everything unless stated: statements FY23–FY25 and 9M26, quarterly P&L 1Q25–3Q26, commitments, shares, partners'],
      ['Anthropic, PBC — earlier prospectus, six months to Jun 30 2026', 'Jun-26 balance sheet and 6M opex by function (gives Q3 alone)'],
      ['research/anthropic/build_dataset.py', 'Every number with its prospectus line, and 100 tie-out checks']
    ]);
    $('#src-g').innerHTML = table(['Term', 'Meaning'], GLOSS.map(([t, d]) => [`<b>${t}</b>`, d]));
  }
});
