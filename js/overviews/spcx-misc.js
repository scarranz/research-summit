// overviews/spcx-misc.js — SpaceX ▸ Deep Dive ▸ Miscellaneous (MISC-*), the research model.
// Ported from SAB's standalone SpaceX dashboard (Drive: Team/SAB/Company Analisys/SpaceX/SpaceX Dashboard, revamp of
// Nov 25 2026; re-synced Dec 1 2026 from spacex-deep-dive/ with the generator described in docs/profiles/SPCX.md): the same data, engine and views, run inside the portal. Styles: css/spcx.css (scoped to .spx).
//
// What is in a file and why (golden rule 10): filings (424B4, 10-Q, Q3 release), Bloomberg consensus (SPCX BBG
// CONSENSUS.xlsx, pulled Nov 25 2026) and sell-side figures (J.P. Morgan Oct 21 2026 and others, named in each footer)
// are frozen here with source and date. The share PRICE is live: it arrives from spcx.js (api.liveQuote, Massive)
// through spcxMiscWire; until then the valuation shows "live price pending". No Summit model exists for SPCX.
//
// Layout of this file: portal shim → shared helpers (from the dashboard core.js) → data (data.js, data-model.js) →
// model engine (model.js) → one registerView per sub-tab → the exports the profile uses.

import { spcxResults } from '../results-data/spcx.js';   // Historic Multiple reads the consensus denominators from the Results dataset
let R = document;                       // query root, set to #co-detailview when the Deep Dive mounts
const VIEWS = {};
function registerView(v){ VIEWS[v.id] = { ...v, built:false }; }   // v.css lives in css/spcx.css (#v-<id> → #spx-<id>)
const $ = s => R.querySelector(s);
const $$ = s => Array.from(R.querySelectorAll(s));
const usd = (m, d=1) => m == null || isNaN(m) ? '—' : (Math.abs(m) >= 1000 ? (m<0?'−':'') + '$' + (Math.abs(m)/1000).toFixed(d) + 'B' : (m<0?'−':'') + '$' + Math.abs(m).toLocaleString('en-US') + 'M');
const num = (x, d=0) => x == null || !isFinite(x) ? '—' : (x<0?'−':'') + Math.abs(x).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const chg = (a, b) => (a==null||b==null||b===0) ? '—' : ((a/b-1)*100 >= 0 ? '+' : '−') + Math.abs((a/b-1)*100).toFixed(0) + '%';
const C = { conn:'#2563EB', si:'#1E2733', space:'#93B1F0', steel:'#3E5A82', sky:'#5E8BEC', fog:'#C8D7F4', grey:'#A9B4C2', deep:'#1B3F94', pos:'#16A34A', neg:'#DC2626' };
const TIP = { backgroundColor:'#1E2733', padding:9, titleFont:{weight:600}, bodyFont:{size:11} };



/* ───── helpers (dashboard core.js, drawn with the portal's components) ───── */
/* Segmented control: <div class="fbg" id="x"><button class="fb active" data-v="a">A</button>…</div> */
function pills(sel, onChange){
  $$(sel + ' .fb, ' + sel + ' .mg-pill').forEach(b => b.onclick = () => {
    $$(sel + ' .fb, ' + sel + ' .mg-pill').forEach(x => x.classList.remove('active')); b.classList.add('active'); onChange(b.dataset.v);
  });
}

/* Drag-to-zoom on both axes + double-click reset. Works on category (index) and linear/log scales. */
function zoomable(chart){
  const cv = chart.canvas, wrap = cv.parentElement; let p0 = null, box = null;
  const orig = {}; Object.keys(chart.options.scales||{}).forEach(k => orig[k] = { min:chart.options.scales[k].min, max:chart.options.scales[k].max });
  const rel = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('mousedown', e => { p0 = rel(e); box = document.createElement('div');
    box.style.cssText = 'position:absolute;border:1px solid #2563EB;background:rgba(37,99,235,.08);pointer-events:none'; wrap.appendChild(box); });
  window.addEventListener('mousemove', e => { if(!p0) return; const [x,y] = rel(e);
    Object.assign(box.style, { left:Math.min(x,p0[0])+'px', top:Math.min(y,p0[1])+'px', width:Math.abs(x-p0[0])+'px', height:Math.abs(y-p0[1])+'px' }); });
  window.addEventListener('mouseup', e => { if(!p0) return; const [x1,y1] = rel(e), [x0,y0] = p0; p0 = null; box.remove();
    const dx = Math.abs(x1-x0), dy = Math.abs(y1-y0); if(dx < 8 && dy < 8) return;
    Object.values(chart.scales).forEach(s => {
      const horiz = s.isHorizontal(); if((horiz && dx < 8) || (!horiz && dy < 8)) return;
      let a = s.getValueForPixel(horiz ? Math.min(x0,x1) : Math.max(y0,y1)), b = s.getValueForPixel(horiz ? Math.max(x0,x1) : Math.min(y0,y1));
      if(a > b) [a,b] = [b,a];
      if(s.type === 'category'){ a = Math.max(0, Math.round(a)); b = Math.round(b); if(b < a) b = a; }
      chart.options.scales[s.id].min = a; chart.options.scales[s.id].max = b;
    });
    chart.update();
  });
  cv.addEventListener('dblclick', () => { Object.keys(orig).forEach(k => { chart.options.scales[k].min = orig[k].min; chart.options.scales[k].max = orig[k].max; }); chart.update(); });
  cv.title = 'Drag to zoom · double-click to reset';
}

/* One chart block = legend + canvas + data table in a dropdown.
   cfg = { labels, series:[{key,label,color,data,type?,dash?,est?}], unit, fmt(v), stacked, horizontal, total, log,
           height:'s'|'d'|'', tableTitle, tableNote, yTitle, extra(chartCfg) }
   Clicking a legend item hides the series, drops it from the table and from the Total column. Nulls draw nothing. */
function chartBlock(root, cfg){
  const hidden = new Set(cfg.hidden || []);
  root.innerHTML = `<div class="mx-leg leg"></div><div class="ov-chart-card mx-chart"><div class="ov-chart-wrap ch-wrap ${cfg.height||''}"><canvas></canvas></div></div>
    <div class="ov-fynote mx-zhint">Drag sideways to zoom, up or down to zoom values; double-click resets. Click a chip to hide a series.</div>
    <div class="rs-collap mx-collap"><button type="button" class="rs-collap-h" data-selfwired="1"><span class="rs-collap-ic">▸</span> ${cfg.tableTitle || 'Period detail'}</button><div class="rs-collap-b" hidden><div class="tw"></div><div class="tn"></div></div></div>`;
  { const hb = root.querySelector('.rs-collap-h'), bb = root.querySelector('.rs-collap-b');
    hb.onclick = () => { bb.hidden = !bb.hidden; hb.querySelector('.rs-collap-ic').textContent = bb.hidden ? '▸' : '▾'; }; }
  const leg = root.querySelector('.leg'), tw = root.querySelector('.tw'), tn = root.querySelector('.tn'), cv = root.querySelector('canvas');

  const fmt = v => (cfg.fmt || (x => num(x)))(v);
  const vis = () => cfg.series.filter(s => !hidden.has(s.key));
  const hz = !!cfg.horizontal;
  const valAxis = { stacked:!!cfg.stacked, type: cfg.log ? 'logarithmic' : 'linear', grid:{color:'#EEF1F5'},
    ticks:{ callback: v => fmt(v) }, title: cfg.yTitle ? { display:true, text:cfg.yTitle, color:'#8A93A0', font:{size:10.5, weight:600} } : undefined };
  if(cfg.yMin != null) valAxis.min = cfg.yMin;
  const catAxis = { stacked:!!cfg.stacked, grid:{display:false}, ticks:{ autoSkip:false, maxRotation:0 } };
  const ds = () => vis().map(s => ({
    label:s.label, data:s.data, type:s.type || cfg.type || 'bar', borderColor:s.color,
    backgroundColor: s.type === 'line' ? s.color : (s.est ? s.color + '66' : s.color),
    borderWidth: s.type === 'line' ? 2 : 0, borderDash: s.dash ? [5,4] : [], pointRadius: s.type === 'line' ? (cfg.pointRadius != null ? cfg.pointRadius : 3) : 0,
    borderRadius: (s.type||cfg.type||'bar') === 'bar' ? 3 : 0, maxBarThickness: 46, spanGaps:false, stack: s.stack, order: s.type === 'line' ? 0 : 1
  }));
  const chartCfg = { type: cfg.type || 'bar', data:{ labels:cfg.labels, datasets:ds() },
    options:{ responsive:true, maintainAspectRatio:false, indexAxis: hz ? 'y' : 'x', interaction:{ mode:'index', intersect:false },
      plugins:{ legend:{display:false}, tooltip:{ ...TIP, callbacks:{ label: c => ' ' + c.dataset.label + ': ' + fmt(hz ? c.parsed.x : c.parsed.y) } } },
      scales: hz ? { x:valAxis, y:catAxis } : { x:catAxis, y:valAxis } } };
  if(cfg.extra) cfg.extra(chartCfg);
  const chart = new Chart(cv, chartCfg); zoomable(chart);
  const drawTable = () => {
    const ss = vis();
    if(cfg.transpose){   // years across the top, one row per series (+ Total row); estimate columns = labels ending in "E"
      /* cfg.growthRows: a "YoY growth" block under the values — one row per series (+ Total), green up / red down */
      const tot = cfg.labels.map((l, i) => { const ok = ss.filter(s => !s.skipTotal).map(s => s.data[i]).filter(v => v != null); return ok.length ? ok.reduce((a,b) => a+b, 0) : null; });
      const dash = '<span style="color:var(--mid)">—</span>';
      const pc = x => x == null || !isFinite(x) ? dash : Math.abs(x) < 0.5 ? '0%'
        : `<span style="color:${x < 0 ? '#DC2626' : '#16A34A'}">${x > 0 ? '+' : '−'}${num(Math.abs(x))}%</span>`;
      const gr = a => a.map((v, i) => i && v != null && a[i-1] != null && a[i-1] !== 0 ? (v / a[i-1] - 1) * 100 : null);
      const u = cfg.unit ? ` <span style="color:var(--mid);font-weight:400">(${cfg.unit})</span>` : '';
      const tcols = [(cfg.seriesHead || '') + u, ...cfg.labels];
      const hasTot = cfg.total && ss.length > 1;
      /* growth sits right under its own row: small grey "YoY" line, green up / red down */
      const gRow = a => [`<span style="font-size:11px;color:var(--mid);padding-left:10px">YoY growth</span>`, ...gr(a).map(x => `<span style="font-size:11px">${pc(x)}</span>`)];
      const trows = [];
      ss.forEach(s => { trows.push(['<b>' + s.label + '</b>', ...s.data.map(v => fmt(v))]); if(cfg.growthRows) trows.push(gRow(s.data)); });
      if(hasTot){ trows.push(['<b>Total</b>', ...tot.map(v => '<b>' + fmt(v) + '</b>')]); if(cfg.growthRows) trows.push(gRow(tot)); }
      tw.innerHTML = table(tcols, trows, new Set(cfg.labels.map((l, i) => /E$/.test(l) ? i+1 : -1)));
      tn.innerHTML = cfg.tableNote ? `<div class="snote" style="margin:0;border:none;border-top:1px solid var(--bdr);border-radius:0">${cfg.tableNote}</div>` : '';
      return;
    }
    const cols = [cfg.rowHead || '', ...ss.map(s => s.label + (cfg.unit ? ` <span style="text-transform:none;letter-spacing:0">(${cfg.unit})</span>` : ''))];
    if(cfg.total && ss.length > 1) cols.push('Total');
    const rows = cfg.labels.map((l, i) => { const vals = ss.map(s => s.data[i]); const r = [l, ...vals.map(v => fmt(v))];
      if(cfg.total && ss.length > 1){ const ok = vals.filter(v => v != null); r.push(ok.length ? '<b>' + fmt(ok.reduce((a,b) => a+b, 0)) + '</b>' : '—'); } return r; });
    tw.innerHTML = table(cols, rows, new Set(ss.map((s,i) => s.est ? i+1 : -1)));
    tn.innerHTML = cfg.tableNote ? `<div class="snote" style="margin:0;border:none;border-top:1px solid var(--bdr);border-radius:0">${cfg.tableNote}</div>` : '';
  };
  const redraw = () => { chart.data.datasets = ds(); chart.update(); drawTable(); legend(leg, cfg.series, hidden, redraw); };
  legend(leg, cfg.series, hidden, redraw); drawTable();
  return { chart, set(newCfg){ Object.assign(cfg, newCfg); chart.data.labels = cfg.labels; Object.values(chart.options.scales).forEach(s => s.stacked = !!cfg.stacked); redraw(); } };
}

function legend(el, items, hidden, onToggle){
  el.innerHTML = items.map(it => `<button type="button" class="rs-leg li${hidden.has(it.key)?' off':''}" data-k="${it.key}"><span class="${it.type==='line'?'rs-leg-line':'ave-leg-act'}" style="background:${it.dash ? 'repeating-linear-gradient(90deg,'+it.color+' 0 4px,transparent 4px 7px)' : (it.est ? it.color+'66' : it.color)}"></span>${it.label}</button>`).join('');
  el.querySelectorAll('.li').forEach(n => n.onclick = () => { const k = n.dataset.k; hidden.has(k) ? hidden.delete(k) : hidden.add(k); onToggle(); });
}

function table(cols, rows, est){
  est = est || new Set();
  return `<div class="twrap mx-twrap"><table class="rt mx-tbl"><thead><tr>${cols.map((c,i)=>`<th class="${est.has(i)?'est':''}">${c}</th>`).join('')}</tr></thead><tbody>` +
    rows.map(r => `<tr>${r.map((c,i)=>`<td class="${i===0?'mx-k':''}${est.has(i)?' est':''}">${c}</td>`).join('')}</tr>`).join('') + '</tbody></table></div>';
}

/* Section shell: title, one-line subtitle, optional controls, body, source note */
const sec = (o) => `<section class="mx-sec"${o.id ? ` id="${o.id}"` : ''}><div class="ew-h">${o.t}</div>${o.s ? `<p class="mx-sub">${o.s}</p>` : ''}${o.ctl ? `<div class="mx-ctl">${o.ctl}</div>` : ''}<div class="mx-body">${o.b}</div>${o.n ? `<div class="ov-fynote mx-src">${o.n}</div>` : ''}</section>`;
const tile = (l, v, s) => `<div class="ov-kpi"><div class="ov-kpi-l">${l}</div><div class="ov-kpi-v">${v}</div><div class="ov-kpi-d muted">${s}</div></div>`;
const seg = (id, label, opts, active) => `<div class="mx-ctl-g"><span class="mx-ctl-l">${label}</span><span class="mg-seg" id="${id}">${opts.map(([v,t]) => `<button type="button" class="mg-pill${v===active?' active':''}" data-v="${v}">${t}</button>`).join('')}</span></div>`;

/* ───── data (dashboard data.js, data-model.js, data-launch.js) ───── */
/* ═════════════ DATA — frozen, nothing is fetched ═════════════
   Company figures are checked against the primary documents: SpaceX Q3 2026 earnings release (Oct 20 2026), Q3 2026
   10-Q (filed Oct 22 2026), Q2 2026 10-Q (filed Aug 4 2026), 424B4 prospectus (Jun 12 2026) and the Q2 and Q3 2026 call
   transcripts. Sell-side figures name the bank and date where they are used. $ millions unless stated. */

const ASOF = 'Sep 30 2026';

/* Income statement, nine months to Sep 30 (Q3 2026 release) */
const IS9M = {
  rev:    { conn:[8159, 12796], si:[2278, 10939], space:[3277, 3348], total:[13714, 27083] },
  opinc:  { conn:[3147, 5211],  si:[-4182, -3295], space:[-181, -1211], total:[-1216, 705] },
  net:[-2590, -413], netAttrib:[-2590, -1084],
  cfo:[4120, 13097], capex:[-13846, -48069], fcf:[-9726, -34972],
  da:[4784, 8934], sbc:[1044, 3833], sharesAvg:[2915, 7274]          // sbc incl. acquisitions; shares = basic average, M
};

/* Shares outstanding (cover of each filing) and net cash (cash + securities − debt and finance leases), .
   IPO as-adjusted (424B4) · Q2 10-Q (Jun 30 balance sheet, cover Aug 4 2026) · Q3 10-Q (Sep 30 balance sheet, cover Oct 15 2026). */
const CAP = { ipo:{ shares:13075.9, netCash:67858 }, q2:{ shares:13181.8, netCash:60645, date:'Aug 4 2026' }, q3:{ shares:13581.1, netCash:51011, date:'Oct 15 2026' } };

/* Q3 2026 alone — what the headline hid */
const Q3 = { net:4404, otherIncome:1025, interestIncome:873, taxCredit:390, relatedPartyOther:561 };

/* Balance sheet, Sep 30 2026 */
const BS = { cash:51294, securities:38561, liquidity:89855, debt:38844, debtRelated:12897, goodwill:48423, deficit:-37448, deferredRev:17520,
             interest9M:1968, interestRelated9M:864 };

/* Sources and uses of cash, 9M 2026 */
const FUND = [
  ['IPO (Jun 2026, net)', 85675], ['New debt', 51834], ['Operating cash flow', 13097], ['Share issuance', 8319],
  ['Debt repaid', -39845], ['Capex', -48069], ['Buybacks', -4426], ['Early-repayment premium', -1153]
];

/* Runway inputs [rev. 17-nov]: 4Q26 capex guide midpoint (company), liquidity left at YE26 (Clear Street),
   TTM FCF (Cestrian), net cash Sep 30 and its Q3 fall (10-Qs: 60,645 → 51,011). fixed2027 = 2027 non-cancellable
   commitments at Sep 30 2026 (Q3 10-Q, Commitments: 25,569; was 21,476 at Dec 31 2025 in the 424B4). They INCLUDE the EchoStar
   spectrum purchase (~19,600: ~11,100 in stock + up to ~8,500 of EchoStar debt payoff; closing expected Nov 2027, 424B4), so
   compute and other commitments are ~6,000 (our split). */
const RUN = { capex4Q:37500, liqYE26:65000, fcfTTM:-39200, netCashQ3:51011, netCashDropQ3:9634, fixed2027:25569, spectrum2027:19600, turbines:805,
              gwYE26:[2.5, 3], gwAdd27:10, ubsCostPerGW:27000 };

/* Connectivity (Starlink), 9M */
const CONN = { subs:[7.2, 13.6], arpu:[84, 67], arpuQ3:69, consumerRev:[5198, 7754], entGovRev:[2961, 5042], ebitda:[5123, 8183],
               sats:11100, markets:174, planesEquipped:3800, planesContracted:12000, backlogEntGov:24000, gmQ3:0.55, tariffPts:3 };

/* Space segment */
const SPACE = { launches:[128, 113], customer:[36, 29], internal:[92, 84], massT:[1627, 1517], ebitda:[803, -199], ebitdaQ3:357,
                starshipRD:[2069, 3231], faaCap:[5, 25], q3Launches:35, q3LaunchesCS:46 };

/* Starship cost ladder — Deutsche Bank estimates, Jul 2026 (not disclosures) */
const LADDER = [
  { k:'Expendable ship',        cost:52, t:65,  kg:4421 },
  { k:'Partial reuse',          cost:30, t:85,  kg:359 },
  { k:'Full reuse',             cost:16, t:100, kg:154 },
  { k:'Full & rapid reuse',     cost:7,  t:150, kg:53 }
];
const F9_KG = [['UBS', 1000], ['Barclays', 3182]];   // Falcon 9 today, $/kg — sources disagree
const ORBIT_KG_NEEDED = 100;                          // Clear Street, citing the S-1: orbital compute needs ~$100/kg (not found verbatim in the 424B4)

/* Orbital vs terrestrial cost of 1 GW — Deutsche Bank, Jul 2026 */
const ORB = [
  { k:'Today (Falcon 9)',        kg:1429, orbital:115, terr:20 },
  { k:'~2029 · partial reuse',   kg:359,  orbital:26,  terr:23 },
  { k:'~2032 · full reuse',      kg:154,  orbital:15,  terr:25 },
  { k:'Later · rapid reuse',     kg:53,   orbital:9,   terr:25 }
];
/* Other terrestrial cost views, $B per GW */
const TERR = { db:null, ubs:40, barclays:55, huang:100 };   // Barclays $50–60B → midpoint; Huang ~$100B (cited in DB footnote)

/* SI (AI / compute), 9M */
const SI = { gw:[0.6, 1.7], ads:[1323, 1248], infra:[955, 9691], total:[2278, 10939], rd:[3331, 7740], capex:[8077, 39995], ebitda:[-813, 5490],
             backlog:63000, backlog12m:42000, rpoJun:47500, topClientShareQ2:0.195, custB3Q:0.345, custB9M:0.242, custA3Q:0.166, guide1Q27:[33000, 37000] };
const CONTRACTS = [
  { k:'Anthropic',     perMonth:1250, mw:480,  gpus:'~325k GPUs', end:'May 2029', src:'424B4' },
  { k:'Google',        perMonth:920,  mw:null, gpus:'~110k GPUs', end:'Jun 2029', src:'Needham, Deutsche Bank' },
  { k:'Reflection AI', perMonth:150,  mw:null, gpus:'GB300s (DB est. 15–20k)', end:'Multi-year', src:'Needham, Deutsche Bank' }
];
/* $M per MW per year */
const PERMW = [['SpaceX · Anthropic', 31], ['SpaceX · Google', 50], ['Other neoclouds', 10.5], ['DB normalised (post-Vera Rubin)', 10]];

/* Defense */
const DEF = { obligFY25:1800, oblig9M26:5900 };
const DEF_CONTRACTS = [
  ['Starshield IDIQ', 13000, 'Pre-approved ceiling, not a purchase commitment'],
  ['Space-Based AMTI', 4160, 'Air moving-target tracking'],
  ['Golden Dome space interceptor', 3200, 'With partners'],
  ['Space Data Network Backbone', 2290, 'Secure LEO data transport for Golden Dome; prototype by end-2027'],
  ['NRO classified constellation', 1800, 'Approximate; limited detail'],
  ['NSSL Phase 3 Lane 1', 1600, '18 Falcon 9 launches']
];

/* Sell-side */
const STREET = [
  { b:'J.P. Morgan',  d:'Jul 7 → Oct 21 2026', r:'Overweight',  pt:500, prev:240, m:'~20× 2028E GAAP EPS (~$25); $225 Jul → $240 Aug → $500 Oct', c:'IPO manager/co-manager; investment-banking client' },
  { b:'UBS',          d:'Jul 7 2026',          r:'Buy',         pt:210, bull:275, bear:120, m:'SOTP 2028E: Space 24× rev, Connectivity 30× EBITDA, AI 28× EBITDA', c:'IPO co-manager' },
  { b:'Needham',      d:'Jul 7 2026',          r:'Buy',         pt:200, m:'SOTP 2028E ≈ 15× EV/sales on $164B; $1T revenue in 2031', c:'IPO co-manager' },
  { b:'Clear Street', d:'Jul 7 → Oct 21 2026', r:'Buy',         pt:248, prev:217, m:'SOTP 2030E: Connectivity 20× EBITDA, SI 15× rev, Space 10× rev', c:'Banker to SpaceX (and ASTS)' },
  { b:'Wells Fargo',  d:'Aug 30 / Sep 28 2026',r:'Overweight',  pt:212, prev:230, m:'30× 2028E EPS (~$7.1)', c:'IPO co-manager, "significant financial interest"' },
  { b:'Deutsche Bank',d:'Jul 7 2026',          r:'—',           pt:255, m:'Orbital compute economics, Starship cost ladder', c:'Same-day initiation (Jul 7)' },
  { b:'Mizuho',       d:'Jul 7 2026',          r:'—',           pt:200, bear:122, m:'Starlink ~76% of satellite broadband in 2030', c:'Same-day initiation (Jul 7)' }
];
/* ═════════════ DATA FOR THE MODEL TABS (Financials · Cash & financing · Valuation) ═════════════
   Frozen. Nothing is fetched. $ millions unless stated. Years are calendar (FYE Dec).
   CONS = Bloomberg consensus (BEst), file "SPCX BBG CONSENSUS.xlsx", Annual sheet, pulled Nov 25 2026.
   JPM  = J.P. Morgan, "Super Intelligence Singularity; Raising PT to $500" (Oct 21 2026), Figure 2 (new estimates).
   Index 0 = 2025A, 1..5 = 2026E..2030E. */

const MYEARS = ['2025A','2026E','2027E','2028E','2029E','2030E'];

const PRICE = { px:125.81, date:'Nov 24 2026', src:'Nasdaq close (Investing.com / TradingView)', sharesOut:13581.1 };

const CONS = {
  asof:'Nov 25 2026',
  space: { rev:[4086,4926.4,7147.6,8224.2,10827.5,17962.6], ebitda:[653,-158.1,1810.0,3130.3,3745.4,6728.0],
           capex:[3832,5842.9,12902.7,11462.8,13517.5,10824.5], da:[757,767.1,1197.5,1922.1,2731.1,3316.0],
           launches:[170,154,201,264,701,1103], starship:[5,4.7,48.7,101.2,522.5,1134.7] },
  conn:  { consumer:[7208,11046.8,16680.3,25580.3,37297.6,51256.7], entgov:[4179,7866.4,14031.2,26305.2,46910.2,75126.6],
           revField:[11387,18756.8,29655.1,50818.8,84300.7,132315.1],
           ebitda:[7168,11913.3,18408.3,32188.3,52029.7,80390.4], capex:[4178,6434.1,19013.1,23736.0,31894.2,39126.5],
           da:[2376,3684.9,5315.7,7101.0,9769.0,13489.6], subs:[8.9,16.02,27.85,46.43,71.46,104.56], arpu:[81,66.68,59.44,53.40,49.31,46.13] },
  si:    { ads:[1844,1997.8,3374.7,5443.6,8608.5,13694.7], infra:[1357,24013.3,156315.3,293574.9,383194.2,497679.9],
           revField:[3201,25643.2,153931.2,317640.8,443387.0,578849.8],
           ebitda:[-1237,14449.8,103890.9,206150.5,282379.9,389319.2], capexField:[12727,75405.4,254219.4,261100.7,268864.0,334972.4],
           da:[3568,9601.5,37015.0,66747.9,88573.0,122755.4], gw:[0.8,2.702,9.547,15.756,22.265,33.756] },
  /* Headline (company-level) fields — a different set of contributors from the segment fields, so segments do not add up to these */
  tot:   { rev:[18674,49399.4,187354.8,340943.0,510344.6,683326.3], ebitda:[6584,25580.7,119658.4,238436.2,350817.9,486023.3],
           cfo:[6785,27418.7,120360.6,235882.3,343237.3,443392.2], capex:[20737,82425.0,263353.5,269456.9,307641.2,378429.7],
           fcf:[-13952,-58272.8,-140369.9,-58300.0,20545.3,70615.5], da:[6701,13983.6,40433.1,74835.0,101752.7,140583.0],
           sbc:[1947,5941.2,12322.8,15401.2,15104.7,16384.6], netInt:[1453,862.7,6362.5,12417.6,15832.7,16763.6],
           tax:[718,-235.4,3076.9,1852.1,16171.1,47397.9], pretax:[-4219,4466.9,65186.5,138618.7,225387.9,316479.4],
           ni:[-4937,2542.2,49482.4,139237.4,217472.1,264255.8],
           shares:[2926,9388.7,12959.9,13143.8,13326.0,13444.9], epsAdj:[-1.69,0.409,4.407,9.542,14.579,18.388], epsGaap:[-1.69,0.275,4.22,8.528,13.189,18.006],
           debtProceeds:[16055,67406.5,156110.8,73075.3,19166.3,-6250.5], debt:[22896,41795.0,187860.5,280916.2,376654.4,420511.1] },
  /* 2027 by quarter (Quarterly sheet) — used only to shape the intra-year cash path */
  q27: { cfo:[19304.7,28542.3,36394.2,46505.5], capex:[47526.5,64821.3,78322.6,99680.4] },
  q4_26: { cfo:14788.8, capex:37511.4 }
};

/* J.P. Morgan, Oct 21 2026 (new estimates). Index 1..5 = 2026E..2030E; index 0 = 2025A from the same table where given. */
const JPM = {
  date:'Oct 21 2026', pt:500, ptBasis:'~20× 2028E GAAP EPS, Dec-2027 target',
  ptHistory:[['Jul 7 2026',225,'~41× 2028E GAAP EPS of $5.50'],['Aug 5 2026',240,''],['Oct 21 2026',500,'~20× 2028E GAAP EPS of ~$25']],
  rev:[18674,51057,254127,616492,822552,1127693], ebitda:[6585,27023,167992,410215,567321,836411],
  capex:[null,87192,294566,389119,286800,400011], fcf:[null,-48228,-81609,-31072,276742,355990],
  cfo:[6786,38965,212957,358047,null,null], epsGaap:[null,0.68,8.24,25.41,30.82,37.71],
  space:{ rev:[4086,5128,7591,7819,8054,8456], ebitda:[653,-64,2861,3117,2961,3674], capex:[3832,5592,11364,5372,6322,6799] },
  conn: { rev:[11387,19083,28576,49244,81706,140208], ebitda:[7168,12134,18070,29450,47124,78126], capex:[4178,5814,22823,25712,38657,50552],
          subs:[8.9,15.8,27.3,42.3,64.3,94.3], arpu:[81,67,55,48,42,38] },
  si:   { rev:[3201,26846,217960,559429,732792,979028], ebitda:[-1237,14953,147061,377648,517235,754610], capex:[12727,75786,260379,358035,241821,342660],
          gw:[0.8,2.8,10.1,20.2,29.3,48.3] },
  arrGrid:{ gw:[7,8,9,10,11,12,13], perW:[20,30,40,50,60] },   // FAQ deck, "Illustrative YE27 ARR potential" = GW × $/W
  launches:{ yrs:['2027E','2028E','2029E','2030E','2031E'], supply:[60,300,1000,2250,5000] },
  /* Illustrative neocloud model per 1 GW (initiation, Jul 2026, Figure 9 / 93) */
  perGW:{ dcBuild:10.0, dcBuildTrad:13.5, itEquip:22.8, itEquipHigh:35, opex:1.73,
          cases:[['$15/W',15,87.2,23.3],['$20/W',20,90.4,40.6],['$50/W',50,96.2,129.9]], highCost15:{ irr:7.2, npv:-5.6 } },
  anthropicBlended:29, anthropicHopper:13, blackwell:50
};

/* Debt stack. On balance sheet: 10-Q Q2 2026 note 9 (Jun 30) and Q3 release total (Sep 30). Saturn: press (Bloomberg, Nov 20–21 2026). */
const DEBT = {
  bsTotal:38844, related:12897, liquidity:89855,
  tranches:[ ['2031',5.350],['2033',5.650],['2036',5.875],['2046',6.600],['2056',6.650] ],
  bondTotal:25000, bondCoupon:5.855, bondEff:6.03, bondWAM:11.7,
  stack:[ ['SpaceX Notes (Jun 2026 bond)',25000,'Unsecured, investment grade, 5 tranches 2031–2056, 5.855% avg coupon'],
          ['Valor sale-leasebacks (related party)',13329,'Colossus equipment sold and leased back; booked as debt (Nov 2025, Jan & Apr 2026)'],
          ['Finance leases',1079,''], ['X notes remnant',27,'2027 and 2030 notes'] ],
  maturities:{ '2026':944, '2027':2402, '2028':2867, '2029':3422, '2030':3597, later:25201 },
  saturn:{ notes:32000, package:44000, gpus:47300, yieldA3:8.259, rating:'Moody\'s A3 / KBRA A- (prelim.)', term:'~5-year lease, hell-or-high-water',
           tranches:[['Class A-3 (Apr 2033)',25200],['Class A-2 (Apr 2031)',4400],['Class B (subordinated)',2400]] },
  bond2031Yield:7.2
};
/* ═════════════ LAUNCH & MASS TO ORBIT — SpaceX vs the world (view lch) ═════════════
   GCAT = Jonathan McDowell's General Catalog of Artificial Space Objects (planet4589.org/space/gcat),
   launch.tsv + satcat.tsv + orgs.tsv, downloaded Dec 1 2026 (file stamp "Updated 2026 Dec 1").
   Rules (same for every provider, so SpaceX and its rivals are counted alike):
   · A launch = orbital-class attempt: GCAT launch codes O* (orbital), D* (deep space) and N* (Starship
     near-orbital tests), successes AND failures; pad explosions before liftoff (code ?E: Falcon 9 AMOS-6 2016,
     New Glenn May 2026) are not launches. Suborbital (HASTE, sounding rockets, missiles) excluded.
     This reproduces SpaceX's own count exactly: 98 / 138 / 170 in 2023 / 24 / 25 (424B4).
   · Mass = sum of the catalogued launch mass of every payload (satcat Type P*) on SUCCESSFUL launches.
     Reconciles with SpaceX's reported mass to orbit within ±4% (1,186 / 1,770 / 2,244 t vs 1,210 / 1,699 / 2,213 t)
     and 1H26 1,033 t vs 1,041 t. GCAT gives no payload mass for Starship test flights (dummy/test payloads).
   · The satellite catalogue is complete only through Jun 2026 (launches from Jul 2026 have no payload rows yet),
     so 2026 mass is shown for Jan–Jun only. Launch counts are complete through Nov 30 2026.
   · Provider = rocket family: Falcon / Starship (SpaceX), Electron (Rocket Lab), Atlas V + Delta IV + Vulcan (ULA),
     New Glenn (Blue Origin), Ariane + Vega + Soyuz-from-Kourou (Arianespace, Europe), Proton / Soyuz / Angara /
     Rokot / Dnepr / Zenit (Russia), every rocket of a Chinese organisation (state + commercial) = China.
     Others = India, Japan, Iran, Korea, Israel, Northrop Grumman, Firefly, Astra, Virgin Orbit, NASA SLS, etc.
     Space Shuttle split out: its "payload" mass includes the ~100 t orbiter itself. */
const LCH_ASOF = 'Nov 30 2026';
const LCH_YEARS = [2006,2007,2008,2009,2010,2011,2012,2013,2014,2015,2016,2017,2018,2019,2020,2021,2022,2023,2024,2025,2026];
const LCH_GROUPS = [   // key, label, colour
  ['SpX-Falcon',  'SpaceX · Falcon',   '#2563EB'],
  ['SpX-Starship','SpaceX · Starship', '#1B3F94'],
  ['China',       'China (all)',       '#D97706'],
  ['Russia',      'Russia',            '#9F1239'],
  ['Europe',      'Arianespace (Europe)', '#7C3AED'],
  ['ULA',         'ULA',               '#475569'],
  ['RocketLab',   'Rocket Lab',        '#0F766E'],
  ['BlueOrigin',  'Blue Origin',       '#0EA5E9'],
  ['Others',      'Others',            '#CBD5E1'],
  ['Shuttle',     'Space Shuttle (NASA)', '#94A3B8']
];
/* N_ALL launches full year · N_JANNOV launches Jan 1–Nov 30 of each year · T_ALL tonnes full year · T_H1 tonnes Jan–Jun */
const LCH = {
  N_ALL:{
    'SpX-Falcon':[1,1,2,1,2,0,2,3,6,7,8,18,21,13,25,31,61,96,134,165,128],
    'SpX-Starship':[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,4,5,4],
    'China':[6,10,11,6,15,19,19,15,16,19,22,18,39,34,39,56,64,67,68,92,87],
    'Russia':[28,26,31,33,30,33,27,33,33,26,17,19,17,22,15,24,21,19,17,17,17],
    'RocketLab':[0,0,0,0,0,0,0,0,0,0,0,1,3,6,7,6,9,9,14,18,19],
    'ULA':[11,13,7,16,8,11,10,11,14,12,12,8,8,5,6,5,8,3,5,6,6],
    'Europe':[5,6,6,7,6,7,10,7,11,12,11,11,11,9,7,7,6,3,3,7,7],
    'BlueOrigin':[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,1],
    'Others':[12,9,8,10,10,11,10,12,12,11,15,15,15,13,15,17,17,24,18,17,15],
    'Shuttle':[3,3,4,5,3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  },
  N_JANNOV:{
    'SpX-Falcon':[1,1,2,1,1,0,2,2,6,6,8,16,18,11,22,26,54,87,121,152,128],
    'SpX-Starship':[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,4,5,4],
    'China':[5,10,8,4,14,16,18,12,12,16,19,14,34,29,35,48,55,54,59,76,87],
    'Russia':[23,22,29,30,27,29,24,29,27,20,16,16,14,18,12,20,21,15,15,15,17],
    'RocketLab':[0,0,0,0,0,0,0,0,0,0,0,1,2,5,6,5,9,8,13,15,19],
    'ULA':[10,10,7,14,8,11,9,10,12,11,10,8,8,4,5,4,8,3,5,5,6],
    'Europe':[4,5,5,6,5,6,8,6,9,10,9,10,9,8,5,5,4,3,2,5,7],
    'BlueOrigin':[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,1],
    'Others':[10,9,7,10,9,10,9,12,11,10,11,14,14,12,13,15,17,22,14,14,15],
    'Shuttle':[2,3,4,5,3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  },
  T_ALL:{
    'SpX-Falcon':[0,0,0.2,0.2,6.8,0,10.2,10.2,27.2,26.6,33.3,101.8,106.3,96.5,284.6,350.4,635.8,1186.3,1769.8,2244.2,1098.4],
    'SpX-Starship':[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    'China':[13.4,24.2,24.3,7.3,32.6,56.4,49.5,29.8,21.8,46.7,54.5,44.6,62.7,69.7,85.6,154.8,160,109.5,149.8,290.1,147.9],
    'Russia':[98.9,81.5,114.9,122.3,112.6,109.4,113.5,117,107.5,94.9,54.9,65.4,44,57.1,46.3,113.2,53.7,55.6,58.3,41.3,29.6],
    'RocketLab':[0,0,0,0,0,0,0,0,0,0,0,0,0.1,0.6,0.7,0.4,1.1,0.8,1.7,2.1,0.9],
    'ULA':[21.9,25.8,20.3,44.4,33,38.8,46.5,60.4,40.3,49.5,56.8,29.6,29.6,44.6,26.3,30.4,48.5,9.8,23.1,61.2,58.3],
    'Europe':[38.6,43.3,56.9,47,45.1,55.9,72.9,52,75.2,59.4,61.2,59.6,54.3,45.2,31,30.8,31.7,13.7,5,15.5,51.3],
    'BlueOrigin':[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,5.1,0],
    'Others':[20.7,12.6,9.7,21.7,10.4,24,21.4,29.5,23.1,21.5,25,31.9,28.1,18.3,21.5,16,25.5,22.5,18.1,34.1,12.3],
    'Shuttle':[293.5,290,385.7,497.5,289.8,293.3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  },
  T_H1:{
    'SpX-Falcon':[0,0,0,0,3,0,4.7,6.5,10.4,24.7,23.1,51.9,56.6,57.5,130.2,243.8,270.6,474.2,894.2,1147.1,1033.1],
    'SpX-Starship':[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    'China':[2.7,13.2,9.1,5.1,8.6,7.4,29.3,9.5,0.3,3.6,19.9,25.1,29,26.8,25.7,69.8,43.7,44.8,63.2,101.8,126.3],
    'Russia':[45.4,33.5,44.4,59.7,58.3,40.4,52.1,65.3,46.1,37.8,41.4,25,18.1,13.4,23.8,46.1,27.5,25.5,26,15,29.6],
    'RocketLab':[0,0,0,0,0,0,0,0,0,0,0,0,0,0.4,0.3,0.2,0.6,0.4,0.8,1.2,0.9],
    'ULA':[15,6.5,16.5,22.3,12.9,29.9,36.5,18.1,16.1,19.9,28.1,14.3,21.1,26,13.3,24.5,14.2,5,14.3,26.5,44.1],
    'Europe':[16,16.3,33.7,12.7,15.2,36.8,27.6,32.4,21.1,20.9,26.9,44.9,20.1,23.3,16.2,1,14.9,6,0,4.7,51.3],
    'BlueOrigin':[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4,0],
    'Others':[10.2,5.6,6.3,2.7,1.3,18.1,5.1,7.7,13.9,4.5,8.4,18,10.5,4.4,10.4,3.9,6.2,10.6,7.4,10.5,11.9],
    'Shuttle':[0,95.5,288.7,199.7,289.8,195.7,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  },
};

/* SpaceX as reported (424B4 key metrics FY23–FY25; Q2 and Q3 2026 releases) */
const LCH_SPX_REP = { years:[2023,2024,2025], falcon:[96,134,165], starship:[2,4,5], total:[98,138,170],
                      massT:[1210,1699,2213], custMassT:[205,282,312], m9:{ launches:113, massT:1517 }, h1:{ launches:78, massT:1041 } };
/* SpaceX Bloomberg consensus (BEst), "SPCX BBG CONSENSUS.xlsx" Annual sheet, pulled Nov 25 2026.
   Falcon + Starship ≠ total in 2029–30: different contributor sets answer each line. */
const LCH_SPX_CONS = { years:[2026,2027,2028,2029,2030], total:[154,201.3,263.8,700.8,1102.9], falcon:[145.1,144.4,140.7,125.5,110.8],
                       starship:[4.7,48.7,101.2,522.5,1134.7], massT:[2222.3,13418.5,22816.1,80820.5,110680.8] };

/* Published 2026 / 2027 launch plans — company or agency numbers only, with a named source (web research Dec 1 2026).
   Media forecasts and industry guesses are left out on purpose (analyst rule: only a number the company or an
   agency published, or with a named source). [2nd-hand] = we saw the figure only in press coverage of the original. No provider publishes tonnes. */
const LCH_PUB = [
  { k:'SpaceX', label:'SpaceX',
    p26:'Falcon ~140–145 <span class="tag n">2nd-hand</span>',
    p27:'Starship “weekly” in 1H27, “twice weekly or maybe even more” later in 2027. No total. Consensus: 201 launches',
    src:'2026: Shotwell, TIME interview (spring 2026), via press. 2027: Musk, Q3 2026 call (Oct 20 2026). Consensus: Bloomberg, Nov 25 2026' },
  { k:'ULA', label:'ULA',
    p26:'18–22 (16–18 Vulcan + 2–4 Atlas V)',
    p27:'None since the Nov 15 Vulcan failure',
    src:'ULA media roundtable, Feb 10 2026 (Spaceflight Now). Vulcan flew twice in 2026; the second flight (Amazon Leo, Nov 15) was lost' },
  { k:'BlueOrigin', label:'Blue Origin',
    p26:'~12, “ambitious” up to 24',
    p27:'None. Return to flight in Jan 2027 <span class="tag n">2nd-hand</span>',
    src:'CEO Dave Limp to Ars Technica, Nov 2025. One New Glenn flight in 2026 (Apr 19, partial failure); pad damaged in a May 29 test explosion. Jan 2027: Limp internal memo, via Reuters (Nov 5 2026)' },
  { k:'Europe', label:'Arianespace',
    p26:'Ariane 6: 7–8',
    p27:'Ariane 6: 9–10 (“full cadence”)',
    src:'CEO David Cavaillolès, annual briefing Jan 15 2026. Vega C (now run by Avio): no count published' },
  { k:'RocketLab', label:'Rocket Lab',
    p26:'“Beat last year’s record” (no number)',
    p27:'Neutron first launch “in 2027”, no date or cadence',
    src:'CEO Peter Beck, Q1 2026 call (May 7 2026) and Q3 2026 call (Nov 10 2026). Count here excludes HASTE (suborbital)' },
  { k:'China', label:'China',
    p26:null, p27:null,
    src:'No official plan found (CASC’s annual blue book for 2026 not located). Figures in the press (>100, ~140 for 2026) are media or industry-executive forecasts, so they are left out' },
  { k:'Russia', label:'Russia',
    p26:null, p27:'Two Soyuz-5 launches in summer 2027; no total',
    src:'Roscosmos head Dmitry Bakanov (Interfax, Expert). No annual count published' }
];

/* Amazon Leo vs Starlink — deployment per year (GCAT, same download).
   Launches = dedicated missions (Starlink: GCAT mission name "Starlink", Falcon only — Starship test flights that carried
   Starlink simulators/V3s are not included; Amazon Leo: every Amazon mission, failures included). 2026 launches to Nov 30.
   Satellites / tonnes = catalogued payloads (Starlink owner SPXS, Amazon owner KUIP); 2026 = Jan–Jun only (catalogue limit).
   Amazon Leo satellite mass ~490 kg is McDowell's estimate; Amazon does not publish it. */
const LCH_LEO = {
  years:[2019,2020,2021,2022,2023,2024,2025,2026],
  star:{ launches:[2,14,17,34,63,89,122,85], sats:[120,833,989,1690,1984,1964,3169,1589], t:[29.2,216.6,263.6,506.2,1002.7,1516.2,1972.3,913.7] },
  amzn:{ launches:[0,0,0,0,1,0,7,9],        sats:[0,0,0,0,2,0,180,187],                   t:[0,0,0,0,1.2,0,88.2,91.6] },
  /* by rocket: contracted (Barclays, Jan 9 2026; Falcon 9 = 3 + the 10 more Amazon disclosed in its Jan 30 2026 FCC filing),
     flown per year (GCAT), satellites per launch (flown missions; Vulcan / New Glenn = Amazon's planned loads) */
  rockets:[
    { r:'Atlas V (ULA)',          c:9,  f23:1, f25:4, f26:4, per:'27' },
    { r:'Falcon 9 (SpaceX)',      c:13, f23:0, f25:3, f26:0, per:'24' },
    { r:'Ariane 6 (Arianespace)', c:18, f23:0, f25:0, f26:4, per:'32–36' },
    { r:'Vulcan (ULA)',           c:38, f23:0, f25:0, f26:1, per:'40', note:'first one lost, Nov 15 2026' },
    { r:'New Glenn (Blue Origin)',c:27, f23:0, f25:0, f26:0, per:'48' }
  ]
};

/* ───── engine (dashboard model.js) ───── */
/* ═════════════ MODEL — one engine shared by Financials, Cash & financing and Valuation ═════════════
   How it works
   · A "base" is a full set of yearly paths taken from a source: Bloomberg consensus (CONS) or J.P. Morgan (JPM).
   · The sliders move the 2027 level of a few drivers; every later year moves with it, so the default
     settings of the Consensus scenario reproduce the consensus segment fields.
   · Financials → cash flow from operations and capex → Cash & financing (how much debt is needed, interest)
     → interest feeds back into net income and cash flow (solved by iteration) → Valuation.
   Everything is in $ millions unless a label says otherwise. Index 0 = 2025A, 1..5 = 2026E..2030E. */

const MODEL = (() => {
  const N = 6, FY = [1,2,3,4,5];
  const avgOf = gw => gw.map((g,i) => i ? (gw[i-1] + g) / 2 : null);
  const sum = (...a) => a.reduce((x,y) => x + (y || 0), 0);

  /* ---------- bases ---------- */
  function consBase(){
    const c = CONS, gw = c.si.gw.slice(), avg = avgOf(gw);
    const siCapex = c.tot.capex.map((t,i) => t - c.space.capex[i] - c.conn.capex[i]);           // residual, so FCF matches the consensus FCF field
    const segE = c.tot.rev.map((_,i) => c.space.ebitda[i] + c.conn.ebitda[i] + c.si.ebitda[i]);
    return {
      key:'cons', gw, perW: c.si.infra.map((x,i) => i ? x / (avg[i]*1000) : null),
      ads: c.si.ads.slice(), siMargin: c.si.ebitda.map((e,i) => e / (c.si.ads[i] + c.si.infra[i])),
      capGW: siCapex.map((x,i) => i ? x / Math.max(0.05, gw[i] - gw[i-1]) : null), siCapex,
      subs: c.conn.subs.slice(), arpu: c.conn.arpu.slice(),
      consumer: c.conn.consumer.slice(), entgov: c.conn.entgov.slice(),
      connMargin: c.conn.ebitda.map((e,i) => e / (c.conn.consumer[i] + c.conn.entgov[i])), connCapex: c.conn.capex.slice(),
      spaceRev: c.space.rev.slice(), spaceEbitda: c.space.ebitda.slice(), spaceCapex: c.space.capex.slice(),
      wc: c.tot.cfo.map((x,i) => x - (segE[i] - c.tot.netInt[i] - c.tot.tax[i])),
      taxRate: c.tot.tax.map((t,i) => c.tot.pretax[i] > 0 ? Math.max(0, t / c.tot.pretax[i]) : 0)
    };
  }
  function jpmBase(){
    const j = JPM, c = CONS, cb = consBase(), gw = j.si.gw.slice(), avg = avgOf(gw);
    const infra = j.si.rev.map((r,i) => r - c.si.ads[i]);
    const share = c.conn.consumer.map((x,i) => x / (x + c.conn.entgov[i]));
    return { ...cb, key:'jpm', gw,
      perW: infra.map((x,i) => i ? x / (avg[i]*1000) : null), ads: c.si.ads.slice(),
      siMargin: j.si.ebitda.map((e,i) => e / j.si.rev[i]),
      capGW: j.si.capex.map((x,i) => i ? x / Math.max(0.05, gw[i] - gw[i-1]) : null), siCapex: j.si.capex.slice(),
      subs: j.conn.subs.slice(), arpu: j.conn.arpu.slice(),
      consumer: j.conn.rev.map((r,i) => r * share[i]), entgov: j.conn.rev.map((r,i) => r * (1 - share[i])),
      connMargin: j.conn.ebitda.map((e,i) => e / j.conn.rev[i]), connCapex: j.conn.capex.slice(),
      spaceRev: j.space.rev.slice(), spaceEbitda: j.space.ebitda.slice(), spaceCapex: j.space.capex.slice() };
  }
  const BASES = { cons: consBase(), jpm: jpmBase() };
  const consSegRev = CONS.tot.rev.map((_,i) => CONS.space.rev[i] + CONS.conn.consumer[i] + CONS.conn.entgov[i] + CONS.si.ads[i] + CONS.si.infra[i]);
  const consAvgGW = avgOf(CONS.si.gw);

  /* default driver values read off a base (2027 = index 2) */
  /* exact base values, so the preset reproduces its source; sliders only round what they display */
  const driversOf = b => ({ base:b.key, gw27:b.gw[2], addMult:100, perW27:b.perW[2], dPerW:0, siM:0,
                            capGW27:b.capGW[2]/1000, subs27:b.subs[2], arpu27:b.arpu[2] });
  const FIN0 = { rate:6.0, saturn:32000, minCash:20000, equity:0, cashYield:4.0, oldRate:6.0, leaseRate:8.26 };

  const PRESETS = {
    bear: { label:'Bear', note:'Slower build (7 GW at YE27), rental price normalising toward $10–15/W by 2030, lower SI margin, costlier GW, softer Starlink',
            a:{ ...driversOf(BASES.cons), gw27:7, addMult:70, perW27:20, dPerW:-8, siM:-10, capGW27:40, subs27:24, arpu27:56 },
            v:{ pe:15, evx:10, ke:11, wacc:10.5, exitX:10, g:2.5 } },
    cons: { label:'Consensus', note:'Bloomberg consensus segment estimates, unchanged',
            a:driversOf(BASES.cons), v:{ pe:20, evx:14, ke:10, wacc:9.5, exitX:14, g:3 } },
    jpm:  { label:'J.P. Morgan', note:'J.P. Morgan Oct 21 2026 estimates run through our engine (their PT: 20× 2028E GAAP EPS)',
            a:driversOf(BASES.jpm), v:{ pe:20, evx:14, ke:10, wacc:9.5, exitX:14, g:3 } },
    bull: { label:'Bull', note:'Musk\'s own targets: 13 GW at YE27 (Q3 call) earning ~$38/W, so ~$500B exit ARR, his "best guess" (Baron, Nov 6); build at ~60% of industry cost (TomorrowX, Nov 18); stronger Starlink',
            a:{ ...driversOf(BASES.cons), gw27:13, addMult:120, perW27:38, dPerW:0, siM:5, capGW27:30, subs27:29.5, arpu27:61 },
            v:{ pe:25, evx:18, ke:9.5, wacc:9, exitX:18, g:3.5 } }
  };

  /* ---------- the engine ---------- */
  function run(a, f, vIn){
    const b = BASES[a.base];
    const o = { gw:[], avg:[], perW:[], infra:[], ads:[], siRev:[], siEbitda:[], siMargin:[], siCapex:[], siDA:[],
                subs:[], arpu:[], consumer:[], entgov:[], connRev:[], connEbitda:[], connCapex:[], connDA:[],
                spaceRev:[], spaceEbitda:[], spaceCapex:[], spaceDA:[],
                rev:[], ebitda:[], da:[], sbc:[], netInt:[], intExp:[], intInc:[], pretax:[], tax:[], ni:[], shares:[], eps:[],
                wc:[], cfo:[], capex:[], fcf:[], ufcf:[] };
    for(let i = 0; i < N; i++){
      const fx = i >= 2;                                    // driver years: 2027E onward
      o.gw[i] = i < 2 ? b.gw[i] : i === 2 ? a.gw27 : o.gw[i-1] + Math.max(0, b.gw[i] - b.gw[i-1]) * a.addMult / 100;
      o.avg[i] = i ? (o.gw[i-1] + o.gw[i]) / 2 : null;
      o.perW[i] = i ? (fx ? b.perW[i] * (a.perW27 / b.perW[2]) * Math.pow(1 + a.dPerW/100, i - 2) : b.perW[i]) : null;
      o.ads[i] = b.ads[i];
      o.infra[i] = i ? o.perW[i] * o.avg[i] * 1000 : CONS.si.infra[0];
      o.siRev[i] = o.ads[i] + o.infra[i];
      o.siMargin[i] = b.siMargin[i] + (fx ? a.siM / 100 : 0);
      o.siEbitda[i] = o.siRev[i] * o.siMargin[i];
      const capGW = i ? b.capGW[i] * (fx ? (a.capGW27 * 1000) / b.capGW[2] : 1) : null;
      o.siCapex[i] = i ? (i < 2 ? b.siCapex[i] : Math.max(0, o.gw[i] - o.gw[i-1]) * capGW) : b.siCapex[0];
      o.siDA[i] = i ? CONS.si.da[i] * o.avg[i] / consAvgGW[i] : CONS.si.da[0];

      o.subs[i] = fx ? b.subs[i] * a.subs27 / b.subs[2] : b.subs[i];
      o.arpu[i] = fx ? b.arpu[i] * a.arpu27 / b.arpu[2] : b.arpu[i];
      const kb = i ? ((b.subs[i-1] + b.subs[i]) / 2) * b.arpu[i] : 1, km = i ? ((o.subs[i-1] + o.subs[i]) / 2) * o.arpu[i] : 1;
      o.consumer[i] = b.consumer[i] * km / kb; o.entgov[i] = b.entgov[i];
      o.connRev[i] = o.consumer[i] + o.entgov[i]; o.connEbitda[i] = o.connRev[i] * b.connMargin[i];
      o.connCapex[i] = b.connCapex[i]; o.connDA[i] = CONS.conn.da[i];

      o.spaceRev[i] = b.spaceRev[i]; o.spaceEbitda[i] = b.spaceEbitda[i]; o.spaceCapex[i] = b.spaceCapex[i]; o.spaceDA[i] = CONS.space.da[i];

      o.rev[i] = o.spaceRev[i] + o.connRev[i] + o.siRev[i];
      o.ebitda[i] = o.spaceEbitda[i] + o.connEbitda[i] + o.siEbitda[i];
      o.da[i] = o.spaceDA[i] + o.connDA[i] + o.siDA[i];
      o.sbc[i] = CONS.tot.sbc[i];
      o.capex[i] = o.spaceCapex[i] + o.connCapex[i] + o.siCapex[i];
      o.wc[i] = b.wc[i] * o.rev[i] / consSegRev[i];
    }
    /* financing ↔ interest, solved by iteration (interest uses average balances) */
    let netInt = CONS.tot.netInt.slice(), fin = null;
    for(let it = 0; it < 6; it++){
      for(let i = 0; i < N; i++){
        o.netInt[i] = netInt[i];
        o.pretax[i] = o.ebitda[i] - o.da[i] - o.sbc[i] - o.netInt[i];
        o.tax[i] = Math.max(0, o.pretax[i] * b.taxRate[i]);
        o.ni[i] = o.pretax[i] - o.tax[i];
        o.cfo[i] = o.ebitda[i] - o.netInt[i] - o.tax[i] + o.wc[i];
        o.fcf[i] = o.cfo[i] - o.capex[i];
      }
      fin = finance(o, f);
      netInt = o.netInt.map((x,i) => i >= 2 ? fin.netInt[i] : x);
    }
    for(let i = 0; i < N; i++){
      o.shares[i] = CONS.tot.shares[i] + (i >= 2 ? fin.newShares : 0);
      o.eps[i] = o.ni[i] / o.shares[i];
      o.ufcf[i] = o.fcf[i] + o.netInt[i] * (1 - b.taxRate[i]);
    }
    /* 2025 is reported: show the actual lines below EBITDA rather than the engine's reconstruction */
    const t = CONS.tot;
    o.netInt[0] = t.netInt[0]; o.pretax[0] = t.pretax[0]; o.tax[0] = t.tax[0]; o.ni[0] = t.pretax[0] - t.tax[0];
    o.cfo[0] = t.cfo[0]; o.capex[0] = t.capex[0]; o.fcf[0] = t.fcf[0]; o.shares[0] = t.shares[0]; o.eps[0] = t.epsGaap[0];
    o.intExp = fin.intExp; o.intInc = fin.intInc;
    o.fin = fin; o.a = a; o.f = f;
    if(vIn) o.val = value(o, vIn);
    return o;
  }

  /* Cash & financing, annual from Sep 30 2026. Saturn-type lease drawn in 2027 and amortised over 5 years from 2028. */
  function finance(o, f){
    const Y = ['2026','2027','2028','2029','2030'];
    const r = { liq:[], debt:[], lease:[], newDebt:[], matur:[], leaseIn:[], leaseOut:[], equityIn:[], netInt:[], intExp:[], intInc:[],
                netDebt:[], lev:[], cover:[], liqPre:[], newShares:0 };
    const fcf9M = IS9M.fcf[1];
    // 2026: Sep 30 balances + 4Q26 free cash flow (model year minus 9M actual); no new debt assumed
    const q4 = o.fcf[1] - fcf9M;
    r.liq[1] = DEBT.liquidity + q4; r.debt[1] = DEBT.bsTotal; r.lease[1] = 0; r.newDebt[1] = 0; r.liqPre[1] = r.liq[1];
    r.netInt[1] = o.netInt[1]; r.intExp[1] = null; r.intInc[1] = null;
    r.netDebt[1] = r.debt[1] - r.liq[1];
    r.newShares = f.equity > 0 ? f.equity / (f.eqPrice || PRICE.px || 135) : 0;   // IPO price if no quote yet
    let oldDebt = DEBT.bsTotal, newDebtStock = 0;
    for(let i = 2; i < 6; i++){
      const y = Y[i-1], m = DEBT.maturities[y] || 0;
      const leaseIn = i === 2 ? f.saturn : 0, leaseOut = i >= 3 ? f.saturn / 5 : 0, eq = i === 2 ? f.equity : 0;
      const pre = r.liq[i-1] + o.fcf[i] - m + leaseIn - leaseOut + eq;
      const need = Math.max(0, f.minCash - pre);
      r.liqPre[i] = pre;
      r.liq[i] = pre + need; r.newDebt[i] = need; r.matur[i] = m; r.leaseIn[i] = leaseIn; r.leaseOut[i] = leaseOut; r.equityIn[i] = eq;
      const oldBoy = oldDebt; oldDebt = Math.max(0, oldDebt - m);
      const newBoy = newDebtStock; newDebtStock += need;
      r.debt[i] = oldDebt + newDebtStock;
      r.lease[i] = Math.max(0, (r.lease[i-1] || 0) + leaseIn - leaseOut);
      const leaseAvg = ((r.lease[i-1] || 0) + r.lease[i]) / 2;
      r.intExp[i] = (oldBoy + oldDebt) / 2 * f.oldRate / 100 + (newBoy + newDebtStock) / 2 * f.rate / 100 + leaseAvg * f.leaseRate / 100;
      r.intInc[i] = (r.liq[i-1] + r.liq[i]) / 2 * f.cashYield / 100;
      r.netInt[i] = r.intExp[i] - r.intInc[i];
      r.netDebt[i] = r.debt[i] + r.lease[i] - r.liq[i];
      r.lev[i] = (r.debt[i] + r.lease[i]) / Math.max(1, o.ebitda[i]);
      r.cover[i] = o.ebitda[i] / Math.max(1, r.intExp[i]);
    }
    r.lev[1] = r.debt[1] / Math.max(1, o.ebitda[1]);
    r.cumNewDebt = r.newDebt.slice(2).reduce((x,y) => x + y, 0);
    r.peakLev = Math.max(...r.lev.slice(2));
    /* 2027 by quarter, consensus shape: cash before any new financing vs with it */
    const wC = CONS.q27.cfo.map(x => x / CONS.q27.cfo.reduce((p,q) => p+q, 0)), wK = CONS.q27.capex.map(x => x / CONS.q27.capex.reduce((p,q) => p+q, 0));
    let pre = r.liq[1], post = r.liq[1]; r.q27 = { pre:[pre], post:[post], raise:[0] };
    for(let q = 0; q < 4; q++){
      const flow = o.cfo[2] * wC[q] - o.capex[2] * wK[q] - (q === 3 ? r.matur[2] : 0) + (q === 0 ? r.leaseIn[2] + r.equityIn[2] : 0);
      pre += flow; post += flow; let raise = 0; if(post < f.minCash){ raise = f.minCash - post; post = f.minCash; }
      r.q27.pre.push(pre); r.q27.post.push(post); r.q27.raise.push(raise);
    }
    r.runOut = (() => { const L = ['YE26','1Q27','2Q27','3Q27','4Q27']; const k = r.q27.pre.findIndex(x => x < 0); return k < 0 ? null : L[k]; })();
    return r;
  }

  /* Valuation. Target year index ty (2..5). PT dated Dec 31 of the year before the target year, then discounted to today. */
  function value(o, v){
    const ty = v.ty, yrs = ty - 2 + 0.1;                // Nov 25 2026 → Dec 31 of (target year − 1)
    const sh = o.shares[ty];
    const pe = { eps:o.eps[ty], pt:o.eps[ty] * v.pe }; pe.pv = pe.pt / Math.pow(1 + v.ke/100, yrs);
    const nd = o.fin.netDebt[ty-1];
    const ev = { ebitda:o.ebitda[ty], ev:o.ebitda[ty] * v.evx, netDebt:nd }; ev.eq = ev.ev - nd; ev.pt = ev.eq / sh; ev.pv = ev.pt / Math.pow(1 + v.ke/100, yrs);
    const w = v.wacc / 100, rows = [];
    let pvSum = 0;
    for(let i = 2; i <= 5; i++){ const t = (i - 2) + 0.5 + 0.1, df = 1 / Math.pow(1 + w, t); rows.push({ y:MYEARS[i], ufcf:o.ufcf[i], df, pv:o.ufcf[i]*df }); pvSum += o.ufcf[i]*df; }
    const tv = v.tv === 'g' ? (w > v.g/100 ? o.ufcf[5] * (1 + v.g/100) / (w - v.g/100) : NaN) : o.ebitda[5] * v.exitX;
    const tvPV = tv / Math.pow(1 + w, 4.1);
    const dcf = { rows, pvSum, tv, tvPV, ev:pvSum + tvPV, netDebt:o.fin.netDebt[1] }; dcf.eq = dcf.ev - dcf.netDebt; dcf.pv = dcf.eq / o.shares[2]; dcf.pt = dcf.pv;
    const pick = v.m === 'ev' ? ev : v.m === 'dcf' ? dcf : pe;
    return { pe, ev, dcf, pick, pv:pick.pv, pt:pick.pt, yrs, up: PRICE.px ? pick.pv / PRICE.px - 1 : null };
  }

  /* ---------- state + subscribers ---------- */
  const st = { scen:'cons', a:{ ...PRESETS.cons.a }, f:{ ...FIN0, eqPrice:PRICE.px },
               v:{ m:'pe', ty:3, tv:'exit', ...PRESETS.cons.v } };
  const subs = [];
  let out = run(st.a, st.f, st.v);
  const notify = () => { out = run(st.a, st.f, st.v); subs.forEach(fn => { try { fn(out, st); } catch(e){ console.error('[model]', e); } }); };
  return {
    BASES, PRESETS, FIN0, st,
    get out(){ return out; },
    clear(){ subs.length = 0; },   // portal: drop the previous mount's listeners when the Deep Dive is rebuilt
    on(fn){ subs.push(fn); fn(out, st); },
    setScenario(k){ const p = PRESETS[k]; st.scen = k; st.a = { ...p.a }; Object.assign(st.v, p.v); notify(); },
    set(group, patch, keepScen){ Object.assign(st[group], patch); if(group !== 'f' && !keepScen) st.scen = 'custom'; notify(); },
    resetFin(){ st.f = { ...FIN0, eqPrice:PRICE.px }; notify(); },
    runPreset(k, vOver){ const p = PRESETS[k]; return run({ ...p.a }, st.f, { ...st.v, ...p.v, ...(vOver||{}) }); },
    run
  };
})();

/* Shared UI bits for the three model tabs */
const fmtB = (m, d=1) => m == null || !isFinite(m) ? '—' : (m < 0 ? '−' : '') + '$' + num(Math.abs(m)/1000, d) + 'B';
const pctS = (x, d=0) => x == null || !isFinite(x) ? '—' : (x < 0 ? '−' : x > 0 ? '+' : '') + Math.abs(x*100).toFixed(d) + '%';
function scenPills(id){
  const opts = [['bear','Bear'],['cons','Consensus'],['jpm','J.P. Morgan'],['bull','Bull']];
  return `<div><span class="ctl-l">Scenario</span><div class="fbg scen-pills" id="${id}">${opts.map(([v,t]) => `<button class="fb" data-v="${v}">${t}</button>`).join('')}<button class="fb cust" data-v="custom" disabled>Custom</button></div></div>`;
}
function wireScenPills(id){
  $$('#' + id + ' .fb[data-v]').forEach(b => { if(b.dataset.v !== 'custom') b.onclick = () => MODEL.setScenario(b.dataset.v); });
  MODEL.on((o, st) => $$('#' + id + ' .fb').forEach(b => b.classList.toggle('active', b.dataset.v === st.scen)));
}
/* slider row: [key, label, min, max, step, fmt, hint] → binds to MODEL.st[group][key] */
function sliderHTML(prefix, defs){
  return defs.map(([k, l, mn, mx, stp, , h]) => `<label><div class="rv">${l} <b id="${prefix}-${k}-v"></b></div><input type="range" id="${prefix}-${k}" min="${mn}" max="${mx}" step="${stp}"><span class="h" id="${prefix}-${k}-h">${h||''}</span></label>`).join('');
}
function wireSliders(prefix, group, defs){
  defs.forEach(([k, , , , , f]) => { const el = $('#' + prefix + '-' + k); el.oninput = () => MODEL.set(group, { [k]: +el.value }); });
  MODEL.on((o, st) => defs.forEach(([k, , , , , f]) => { const el = $('#' + prefix + '-' + k); if(+el.value !== st[group][k]) el.value = st[group][k]; $('#' + prefix + '-' + k + '-v').textContent = f(st[group][k]); }));
}

/* ───── view: fin ───── */
/* Financials — Bloomberg consensus as the base, J.P. Morgan as the reference, a few drivers you can move */
const FIN_DRIVERS = [
  ['gw27',   'Compute at end-2027',        4, 16, 0.1, v => num(v,1) + ' GW'],
  ['addMult','GW added 2028–30',           0, 200, 5,  v => v + '% of base'],
  ['perW27', 'Revenue per watt, 2027',     8, 45, 0.5, v => '$' + num(v,1) + '/W'],
  ['dPerW',  'Extra price change, 2028–30',-20, 10, 1, v => (v>0?'+':'') + v + '% / yr'],
  ['siM',    'Compute EBITDA margin',     -25, 15, 1,  v => (v>0?'+':'') + v + ' pp vs base'],
  ['capGW27','Capex per GW added, 2027',   20, 60, 0.5, v => '$' + num(v,1) + 'B'],
  ['subs27', 'Starlink subscribers, end-2027', 15, 35, 0.1, v => num(v,1) + 'M'],
  ['arpu27', 'Starlink ARPU, 2027',        40, 75, 0.5, v => '$' + num(v,1) + '/mo']
];

registerView({ id:'fin',
  html: `
  <div class="ov-kpis mx-kpis" id="fin-tiles"></div>

  ${sec({ t:'The forecast and what drives it', s:'Defaults are the Bloomberg consensus. Move a driver and every later year moves with it; Funding and Valuation follow',
    ctl:`<div class="ctls">${scenPills('fin-sc')}</div>`,
    b:`<div class="calc">
      <div class="inp">
        <div class="pt" style="margin:0">Compute (SI)</div>
        ${sliderHTML('fin', FIN_DRIVERS.slice(0,6))}
        <div class="pt" style="margin:6px 0 0">Starlink</div>
        ${sliderHTML('fin', FIN_DRIVERS.slice(6))}
      </div>
      <div>
        <div class="ctls" style="margin-bottom:10px">${seg('fin-m','Show',[['rev','Revenue'],['ebitda','Adj. EBITDA'],['fcf','Free cash flow'],['eps','EPS']],'rev')}</div>
        <div id="fin-c"></div>
        <div class="snote" id="fin-scnote" style="margin-top:12px"></div>
      </div>
    </div>`,
    n:'Base = Bloomberg consensus (BEst) segment fields, pulled Nov 25 2026. "Revenue per watt" is blended revenue per watt of average installed compute (third-party rentals plus Grok/Cursor), the way J.P. Morgan frames the $500B–1T ARR target. Space is held at the base. Interest comes back from Funding.' })}

  ${sec({ t:'Income statement — Bloomberg consensus', s:'2023–2025 reported, 2026–2030 consensus. $B unless stated; growth, margins and % of revenue sit under each line',
    ctl:`<div class="ctls">${seg('fin-isv','Show',[['full','Lines + growth & margins'],['main','Lines only']],'full')}</div>`,
    b:`<div class="tw" id="fin-t"></div>`,
    n:'Reported years: SpaceX 424B4 prospectus (FY2023–FY2025) as carried in the Bloomberg export; segment actuals from the 424B4 segment note. Estimates: Bloomberg consensus (BEst), "SPCX BBG CONSENSUS.xlsx", pulled Nov 25 2026. <b>Reading the consensus:</b> each Bloomberg field averages a different set of analysts, so the lines do not always add up. The grey "reconciling" rows show that gap instead of hiding it (for example segment revenue vs the total-revenue field, or pre-tax income less tax vs net income). In reported years those rows are real items: restructuring and impairment, other income, minority interests.' })}

  ${sec({ t:'What a gigawatt earns', s:'The compute business is a price-per-watt business. The number to watch is $/W, not GW',
    b:`<div class="cols2">
      <div><div class="pt">Year-end 2027 ARR = GW × $ per watt (J.P. Morgan grid)</div><div class="tw" id="fin-arr"></div>
        <div class="pt" style="margin-top:16px">Payback on one GW in our model</div><div id="fin-pb"></div></div>
      <div><div class="pt">One GW, J.P. Morgan illustrative model</div>
        <div class="tw">${table(['Rental price','Adj. EBITDA margin','IRR'], JPM.perGW.cases.map(r => [r[0], r[2].toFixed(1) + '%', r[3].toFixed(1) + '%']))}</div>
        <ul class="pl" style="margin-top:12px">
          <li><strong>Cost to build:</strong> ~$${JPM.perGW.dcBuild}M/MW for the data center (vs $${JPM.perGW.dcBuildTrad}M for a traditional developer) plus ~$${JPM.perGW.itEquip}B of GPUs → ~$33B per GW. Management, per J.P. Morgan (Oct 21 2026): a cost per GW "in the mid-$30’sB range, potentially well below the costs of others".</li>
          <li><strong>What breaks it:</strong> with GPUs at ~$${JPM.perGW.itEquipHigh}B per GW and $15/W, the IRR falls to <strong>${JPM.perGW.highCost15.irr}%</strong> and NPV turns negative. Normalisation toward $10–15/W (Deutsche Bank, Clear Street) is the case to stress.</li>
          <li><strong>Price today:</strong> Anthropic pays a blended ~$${JPM.anthropicBlended}/W (Hopper ~$${JPM.anthropicHopper}, Blackwell ~$${JPM.blackwell}); Google ~$50; pricing "slightly above the high end of the $30 to $50 per watt range" (CFO, Q3 call); Vera Rubin expected ~40% above GB300 (SemiAnalysis via J.P. Morgan).</li>
        </ul></div>
    </div>`,
    n:'J.P. Morgan initiation (Jul 7 2026, Figures 9, 93 and the Anthropic/Google contract pages), Key Investor FAQs (Nov 2026) and the Oct 21 note. Payback = capex per GW ÷ annual EBITDA per GW at the model\'s 2027 price and margin.' })}
  `,
  init(){
    wireScenPills('fin-sc');
    wireSliders('fin', 'a', FIN_DRIVERS);
    let metric = 'rev', isView = 'full', blk = null;
    const L = MYEARS;
    const hints = { gw27:b => b.gw[2], perW27:b => b.perW[2], capGW27:b => b.capGW[2]/1000, subs27:b => b.subs[2], arpu27:b => b.arpu[2] };
    const BC = MODEL.BASES.cons, BJ = MODEL.BASES.jpm;
    Object.entries(hints).forEach(([k, g]) => { const d = FIN_DRIVERS.find(x => x[0] === k); $('#fin-' + k + '-h').textContent = 'Consensus ' + d[5](+g(BC).toFixed(1)) + ' · J.P. Morgan ' + d[5](+g(BJ).toFixed(1)); });
    $('#fin-addMult-h').textContent = 'Base adds ' + [3,4,5].map(i => num(BC.gw[i]-BC.gw[i-1],1)).join(' / ') + ' GW (cons.)';
    $('#fin-dPerW-h').textContent = 'On top of the base path (cons. $/W falls ~11%/yr)';
    $('#fin-siM-h').textContent = 'Cons. 2027 margin ' + (BC.siMargin[2]*100).toFixed(0) + '% · J.P. Morgan ' + (BJ.siMargin[2]*100).toFixed(0) + '%';

    const chartCfg = o => {
      const est = i => i > 0;
      if(metric === 'rev') return { labels:L, unit:'$B', fmt:v => '$' + num(v,0) + 'B', type:'bar', stacked:true, rowHead:'Year', total:false,
        series:[ { key:'sp', label:'Space', color:C.space, data:o.spaceRev.map(x => x/1000), stack:'m' },
                 { key:'co', label:'Starlink', color:C.conn, data:o.connRev.map(x => x/1000), stack:'m' },
                 { key:'si', label:'Compute (SI)', color:C.si, data:o.siRev.map(x => x/1000), stack:'m' },
                 { key:'cb', label:'Consensus total field', color:C.grey, type:'line', dash:true, stack:'cb', data:CONS.tot.rev.map(x => x/1000) },
                 { key:'jp', label:'J.P. Morgan', color:'#B45309', type:'line', dash:true, stack:'jp', data:JPM.rev.map(x => x/1000) } ],
        tableNote:'Bars: our model by segment. Lines: the Bloomberg total-revenue field and J.P. Morgan\'s published total.' };
      const line = (k, lab, cons, jpm, f, u) => ({ labels:L, unit:u, fmt:f, rowHead:'Year', type:'bar', stacked:false,
        series:[ { key:'m', label:'Our model · ' + lab, color:C.conn, data:o[k].map(x => k === 'eps' ? x : x/1000) },
                 { key:'c', label:'Bloomberg consensus', color:C.grey, type:'line', dash:true, data:cons },
                 { key:'j', label:'J.P. Morgan', color:'#B45309', type:'line', dash:true, data:jpm } ] });
      if(metric === 'ebitda') return line('ebitda', 'Adj. EBITDA', CONS.tot.ebitda.map(x => x/1000), JPM.ebitda.map(x => x/1000), v => '$' + num(v,0) + 'B', '$B');
      if(metric === 'fcf') return line('fcf', 'FCF', CONS.tot.fcf.map(x => x/1000), JPM.fcf.map(x => x == null ? null : x/1000), v => '$' + num(v,0) + 'B', '$B');
      return line('eps', 'diluted EPS (GAAP-like)', CONS.tot.epsGaap, JPM.epsGaap, v => '$' + num(v,2), '$/share');
    };
    pills('#fin-m', v => { metric = v; blk.set({ stacked:false, total:false, tableNote:'', ...chartCfg(MODEL.out) }); });
    pills('#fin-isv', v => { isView = v; drawTable(); });

    /* ── Income statement: Bloomberg consensus only (no model). 8 columns: 2023A–2025A reported, 2026E–2030E consensus.
          Consolidated lines: Bloomberg export (reported columns = 424B4). Segment actuals: 424B4 segment note. $M in, $B out. */
    const ISY = ['2023A','2024A','2025A','2026E','2027E','2028E','2029E','2030E'], NA = 3;
    const IS = {
      rev:[10387,14015,18674,49399.4,187354.8,340943.0,510344.6,683326.3], cogs:[6110,7996,9451,20798.9,71516.3,134950.7,184445.5,248610.7],
      gp:[4277,6019,9223,28228.8,114350.3,230355.6,336279.4,463355.7], rnd:[2105,3464,8643,18107.7,44196.4,59500.9,74154.8,94000.8],
      sga:[1665,1813,2644,5224.2,13378.6,20760.9,25631.0,33249.6], oi:[-3505,466,-2589,5900.7,77775.4,197254.8,290980.3,405811.2],
      da:[1897,2977,5915,13983.6,40433.1,74835.0,101752.7,140583.0], ebitda:[3821,5350,6584,25580.7,119658.4,238436.2,350817.9,486023.3],
      sbc:[679,784,1947,5941.2,12322.8,15401.2,15104.7,16384.6], netInt:[1444,1209,1453,862.7,6362.5,12417.6,15832.7,16763.6],
      pretax:[-4991,242,-4219,4466.9,65186.5,138618.7,225387.9,316479.4], tax:[-363,-549,718,-235.4,3076.9,1852.1,16171.1,47397.9],
      ni:[-4628,791,-4937,2542.2,49482.4,139237.4,217472.1,264255.8], sh:[2759,9956,2926,9388.7,12959.9,13143.8,13326.0,13444.9],
      eps:[-1.68,0.079,-1.69,0.275,4.22,8.528,13.189,18.006], epsAdj:[null,null,null,0.409,4.407,9.542,14.579,18.388],
      cfo:[4520,5776,6785,27418.7,120360.6,235882.3,343237.3,443392.2], capex:[4415,11163,20737,82425.0,263353.5,269456.9,307641.2,378429.7],
      fcf:[105,-5387,-13952,-58272.8,-140369.9,-58300.0,20545.3,70615.5],
      seg:{ space:{ n:'Space', rev:[3557,3796,4086,...CONS.space.rev.slice(1)], eb:[997,1154,653,...CONS.space.ebitda.slice(1)] },
            conn: { n:'Starlink (Connectivity)', rev:[3869,7599,11387,...CONS.conn.revField.slice(1)], eb:[1602,3849,7168,...CONS.conn.ebitda.slice(1)] },
            si:   { n:'SI — AI & compute', rev:[2961,2620,3201,...CONS.si.revField.slice(1)], eb:[1222,347,-1237,...CONS.si.ebitda.slice(1)] } },
      gw:[0,0.3,0.8,...CONS.si.gw.slice(1)], subs:[2.3,4.4,8.9,...CONS.conn.subs.slice(1)], arpu:[99,91,81,...CONS.conn.arpu.slice(1)]
    };
    const nb = x => x == null || isNaN(x) ? '—' : (x <= -50 ? '−' : '') + num(Math.abs(x) < 50 ? 0 : Math.abs(x)/1000, 1);
    const pc = x => x == null || !isFinite(x) ? '—' : (x < 0 ? '−' : '') + Math.abs(x*100).toFixed(1) + '%';
    const yoy = a => a.map((v,i) => (i === 0 || a[i-1] == null || v == null || a[i-1] <= 0 || v <= 0) ? null : v/a[i-1] - 1);
    const of = (a, b) => a.map((v,i) => v == null || !b[i] ? null : v/b[i]);
    const neg = a => a.map(v => v == null ? null : -v);
    const segSum = k => IS.rev.map((_,i) => IS.seg.space[k][i] + IS.seg.conn[k][i] + IS.seg.si[k][i]);
    /* row kinds: s = section header · m = main line (bold) · l = line · i = indented line · g = growth/margin (muted) · r = reconciling (grey) */
    const buildIS = () => {
      const R = [], S = t => R.push(['s', t]), M = (l, a) => R.push(['m', l, a.map(nb)]), L = (l, a, k) => R.push([k || 'l', l, a.map(nb)]),
            G = (l, a) => R.push(['g', l, a.map(pc)]);
      S('Revenue');
      M('Revenue', IS.rev); G('growth', yoy(IS.rev));
      Object.values(IS.seg).forEach(s => { L(s.n, s.rev, 'i'); G('growth', yoy(s.rev)); G('% of revenue', of(s.rev, IS.rev)); });
      L('Reconciling: segments vs total field', segSum('rev').map((v,i) => i < NA ? null : IS.rev[i] - v), 'r');
      S('Gross profit and operating costs');
      L('Cost of revenue', neg(IS.cogs)); G('% of revenue', of(IS.cogs, IS.rev));
      M('Gross profit', IS.gp); G('gross margin', of(IS.gp, IS.rev));
      L('Research & development', neg(IS.rnd)); G('% of revenue', of(IS.rnd, IS.rev));
      L('Selling, general & administrative', neg(IS.sga)); G('% of revenue', of(IS.sga, IS.rev));
      L('Restructuring, impairment & other · reconciling (est.)', IS.gp.map((g,i) => IS.oi[i] - (g - IS.rnd[i] - IS.sga[i])), 'r');
      M('Operating income', IS.oi); G('operating margin', of(IS.oi, IS.rev));
      S('Adjusted EBITDA (company definition)');
      L('Depreciation & amortization', IS.da); G('% of revenue', of(IS.da, IS.rev));
      L('Stock-based compensation', IS.sbc); G('% of revenue', of(IS.sbc, IS.rev));
      M('Adj. EBITDA', IS.ebitda); G('margin', of(IS.ebitda, IS.rev)); G('growth', yoy(IS.ebitda));
      Object.values(IS.seg).forEach(s => { L(s.n, s.eb, 'i'); G('segment margin', of(s.eb, s.rev)); });
      L('Reconciling: segments vs total field', segSum('eb').map((v,i) => i < NA ? null : IS.ebitda[i] - v), 'r');
      S('Operating income to EPS');
      L('Net interest', neg(IS.netInt));
      L('Other non-operating · reconciling (est.)', IS.pretax.map((p,i) => p - (IS.oi[i] - IS.netInt[i])), 'r');
      M('Pre-tax income', IS.pretax); G('pre-tax margin', of(IS.pretax, IS.rev));
      L('Income tax', neg(IS.tax)); G('effective tax rate', IS.tax.map((t,i) => IS.pretax[i] > 0 ? t/IS.pretax[i] : null));
      L('Minority interests · reconciling (est.)', IS.ni.map((n,i) => n - (IS.pretax[i] - IS.tax[i])), 'r');
      M('Net income', IS.ni); G('net margin', of(IS.ni, IS.rev));
      R.push(['l', 'Diluted shares (M)', IS.sh.map(x => num(x))]);
      R.push(['m', 'Diluted EPS, GAAP ($)', IS.eps.map(x => x < 0 ? '−' + num(-x,2) : num(x,2))]); G('growth', yoy(IS.eps));
      R.push(['i', 'Adjusted EPS, consensus ($)', IS.epsAdj.map(x => x == null ? '—' : num(x,2))]);
      S('Cash flow');
      L('Cash from operations', IS.cfo); G('% of revenue', of(IS.cfo, IS.rev));
      L('Capital expenditures', neg(IS.capex)); G('% of revenue', of(IS.capex, IS.rev));
      M('Free cash flow', IS.fcf); G('FCF margin', of(IS.fcf, IS.rev));
      S('Operating drivers');
      R.push(['l', 'Compute online, year-end (GW)', IS.gw.map(x => num(x,1))]);
      R.push(['l', 'Starlink subscribers, year-end (M)', IS.subs.map(x => num(x,1))]);
      R.push(['l', 'Starlink ARPU ($ / month)', IS.arpu.map(x => num(x,0))]);
      return R;
    };
    const drawTable = () => {
      const rows = buildIS().filter(r => isView === 'full' || (r[0] !== 'g'));
      const est = i => i >= NA ? ' est' : '', first = i => i === NA ? ' isx-cut' : '';
      $('#fin-t').innerHTML = '<table class="isx"><thead><tr><th>$B unless stated</th>' + ISY.map((y,i) => `<th class="${(est(i)+first(i)).trim()}">${y}</th>`).join('') + '</tr></thead><tbody>' +
        rows.map(r => r[0] === 's'
          ? `<tr class="isx-s"><td colspan="${ISY.length + 1}">${r[1]}</td></tr>`
          : `<tr class="isx-${r[0]}"><td>${r[1]}</td>${r[2].map((v,i) => `<td class="${(est(i)+first(i)).trim()}">${v}</td>`).join('')}</tr>`).join('') + '</tbody></table>';
    };

    MODEL.on(o => {
      const c = CONS.tot, i = 2;
      $('#fin-tiles').innerHTML =
        tile('Revenue 2027E', fmtB(o.rev[i],0), 'Consensus ' + fmtB(c.rev[i],0) + ' · JPM ' + fmtB(JPM.rev[i],0)) +
        tile('Adj. EBITDA 2027E', fmtB(o.ebitda[i],0), (o.ebitda[i]/o.rev[i]*100).toFixed(0) + '% margin · cons. ' + fmtB(c.ebitda[i],0)) +
        tile('Free cash flow 2027E', fmtB(o.fcf[i],0), 'CFO ' + fmtB(o.cfo[i],0) + ' − capex ' + fmtB(o.capex[i],0)) +
        tile('EPS 2027E / 2028E', '$' + num(o.eps[2],2) + ' / $' + num(o.eps[3],2), 'Cons. $' + num(c.epsGaap[2],2) + ' / $' + num(c.epsGaap[3],2) + ' GAAP');
      const st = MODEL.st, p = MODEL.PRESETS[st.scen];
      $('#fin-scnote').innerHTML = '<b>' + (p ? p.label : 'Custom') + ':</b> ' + (p ? p.note : 'drivers moved from a preset; the base paths are ' + (st.a.base === 'jpm' ? 'J.P. Morgan' : 'consensus') + '.');
      if(!blk) blk = chartBlock($('#fin-c'), chartCfg(o)); else blk.set({ stacked:false, total:false, tableNote:'', ...chartCfg(o) });
      drawTable();
      /* ARR grid with the model's point marked */
      const g = JPM.arrGrid, gwM = o.gw[2], pwM = o.perW[2];
      $('#fin-arr').innerHTML = table(['GW \\ $/W', ...g.perW.map(x => '$' + x)], g.gw.map(G => [G + ' GW', ...g.perW.map(W => { const hit = Math.abs(G - gwM) < 0.5 && Math.abs(W - pwM) < 5; return (hit ? '<b style="color:var(--accent)">' : '') + '$' + num(G*W) + 'B' + (hit ? '</b>' : ''); })]))
        + `<div class="snote" style="margin:0;border:none;border-top:1px solid var(--bdr);border-radius:0">Our model: ${num(gwM,1)} GW × $${num(pwM,1)}/W ≈ <b>$${num(gwM*pwM,0)}B</b> exit ARR on installed capacity. Management target $500B–1T; J.P. Morgan ~$400B.</div>`;
      const capGW = o.siCapex[2] / Math.max(0.05, o.gw[2] - o.gw[1]) / 1000, ebGW = o.perW[2] * o.siMargin[2];
      $('#fin-pb').innerHTML = `<div class="res" style="grid-template-columns:repeat(3,1fr);margin:6px 0 0">${tile('Capex per GW', '$' + num(capGW,1) + 'B', '2027, model')}${tile('EBITDA per GW-year', '$' + num(ebGW,1) + 'B', '$' + num(o.perW[2],1) + '/W × ' + (o.siMargin[2]*100).toFixed(0) + '%')}${tile('Payback', num(capGW/ebGW,1) + ' yrs', 'CFO: "payback of less than a year" at current pricing (Q3 call)')}</div>`;
    });
  }
});

/* ───── view: cash ───── */
/* Funding — Bloomberg consensus cash flow meets the balance sheet: how much new debt the plan needs, and what it does to leverage.
   The cash flow is ONLY Bloomberg consensus (CONS, Nov 25 2026). The only inputs are the financing choices that decide how the gap is filled.
   Those inputs live in MODEL.st.f (shared with Valuation, which reads the lease and any equity raised); no scenario driver is used here. */
const CASH_DRIVERS = [
  ['minCash',  'Minimum cash kept',          5000, 60000, 1000, v => fmtB(v,0), 'Debt is raised to stay above this'],
  ['rate',     'Rate on new debt',           4, 10, 0.1,       v => num(v,1) + '%', 'June bond: 5.86% coupon; 2031s now yield ~7.2%'],
  ['saturn',   'Off-balance GPU lease, 2027', 0, 100000, 1000, v => fmtB(v,0), 'Saturn trust (Nov 20): ~$32B notes at ~8.3%, 5-yr lease'],
  ['equity',   'New equity raised, 2027',    0, 150000, 5000, v => fmtB(v,0), 'Management told J.P. Morgan it is not considering it'],
  ['cashYield','Yield on cash',              0, 6, 0.1,        v => num(v,1) + '%', 'Interest income on liquidity']
];

/* Financing on top of the consensus cash flow. Index 1 = 4Q26 only (from Sep 30 2026), 2..5 = 2027E..2030E.
   Free cash flow = consensus CFO − consensus capex (so every table foots). Interest is computed for cost and coverage only:
   consensus CFO already carries the consensus's own interest, so it is not deducted a second time. */
function cashFinance(f){
  const T = CONS.tot, oldRate = f.oldRate != null ? f.oldRate : 6.0, leaseRate = f.leaseRate != null ? f.leaseRate : 8.26;
  const r = { cfo:[], capex:[], fcf:[], liq:[], debt:[], lease:[], newDebt:[], matur:[], leaseIn:[], leaseOut:[], equityIn:[],
              intExp:[], intInc:[], netInt:[], netDebt:[], lev:[], cover:[], ebitda:T.ebitda };
  r.cfo[1] = CONS.q4_26.cfo; r.capex[1] = CONS.q4_26.capex;
  for(let i = 2; i < 6; i++){ r.cfo[i] = T.cfo[i]; r.capex[i] = T.capex[i]; }
  for(let i = 1; i < 6; i++) r.fcf[i] = r.cfo[i] - r.capex[i];
  // 4Q26: Sep 30 balances + consensus 4Q26 cash flow; debt raised only if cash would fall below the minimum
  const pre26 = DEBT.liquidity + r.fcf[1], need26 = Math.max(0, f.minCash - pre26);
  r.liq[1] = pre26 + need26; r.newDebt[1] = need26; r.debt[1] = DEBT.bsTotal + need26; r.lease[1] = 0;
  r.matur[1] = 0; r.leaseIn[1] = 0; r.leaseOut[1] = 0; r.equityIn[1] = 0;
  r.netDebt[1] = r.debt[1] - r.liq[1]; r.lev[1] = r.debt[1] / Math.max(1, T.ebitda[1]);
  let oldDebt = DEBT.bsTotal, newStock = need26;
  for(let i = 2; i < 6; i++){
    const m = DEBT.maturities[String(2025 + i)] || 0;
    const leaseIn = i === 2 ? f.saturn : 0, leaseOut = i >= 3 ? f.saturn / 5 : 0, eq = i === 2 ? f.equity : 0;
    const pre = r.liq[i-1] + r.fcf[i] - m + leaseIn - leaseOut + eq, need = Math.max(0, f.minCash - pre);
    r.liq[i] = pre + need; r.newDebt[i] = need; r.matur[i] = m; r.leaseIn[i] = leaseIn; r.leaseOut[i] = leaseOut; r.equityIn[i] = eq;
    const oldBoy = oldDebt, newBoy = newStock; oldDebt = Math.max(0, oldDebt - m); newStock += need;
    r.debt[i] = oldDebt + newStock;
    r.lease[i] = Math.max(0, r.lease[i-1] + leaseIn - leaseOut);
    r.intExp[i] = (oldBoy + oldDebt) / 2 * oldRate / 100 + (newBoy + newStock) / 2 * f.rate / 100 + (r.lease[i-1] + r.lease[i]) / 2 * leaseRate / 100;
    r.intInc[i] = (r.liq[i-1] + r.liq[i]) / 2 * f.cashYield / 100;
    r.netInt[i] = r.intExp[i] - r.intInc[i];
    r.netDebt[i] = r.debt[i] + r.lease[i] - r.liq[i];
    r.lev[i] = (r.debt[i] + r.lease[i]) / Math.max(1, T.ebitda[i]);
    r.cover[i] = T.ebitda[i] / Math.max(1, r.intExp[i]);
  }
  r.cumNewDebt = r.newDebt.slice(2).reduce((a,b) => a + b, 0);
  r.consProceeds = T.debtProceeds.slice(2).reduce((a,b) => a + b, 0);
  r.peakLev = Math.max(...r.lev.slice(2));
  r.peakYear = MYEARS[2 + r.lev.slice(2).indexOf(r.peakLev)];
  /* 2027 by quarter: the shape of the consensus quarterly CFO and capex, scaled to the annual consensus so YE27 ties to the yearly view */
  const sC = CONS.q27.cfo.reduce((a,b) => a + b, 0), sK = CONS.q27.capex.reduce((a,b) => a + b, 0);
  let pre = r.liq[1], post = r.liq[1]; r.q27 = { pre:[pre], post:[post], raise:[0] };
  for(let q = 0; q < 4; q++){
    const flow = r.cfo[2] * CONS.q27.cfo[q] / sC - r.capex[2] * CONS.q27.capex[q] / sK - (q === 3 ? r.matur[2] : 0) + (q === 0 ? r.leaseIn[2] + r.equityIn[2] : 0);
    pre += flow; post += flow; let raise = 0; if(post < f.minCash){ raise = f.minCash - post; post = f.minCash; }
    r.q27.pre.push(pre); r.q27.post.push(post); r.q27.raise.push(raise);
  }
  const L = ['YE26','1Q27','2Q27','3Q27','4Q27'], k = r.q27.pre.findIndex(x => x < 0);
  r.runOut = k < 0 ? null : L[k];
  r.q27sum = { cfo:sC, capex:sK };
  return r;
}

registerView({ id:'cash',
  html: `
  <div class="ov-kpis mx-kpis" id="cash-tiles"></div>

  ${sec({ t:'Funding the plan', s:'The cash flow is Bloomberg consensus; you choose only how the gap is filled',
    b:`<div class="calc">
      <div class="inp">${sliderHTML('cash', CASH_DRIVERS)}
        <button class="fb" id="cash-reset" style="align-self:flex-start;border:1px solid var(--bdr);border-radius:8px;padding:6px 10px">Reset financing inputs</button></div>
      <div><div class="res" id="cash-res"></div>
        <div class="ctls" style="margin-bottom:10px">${seg('cash-v','View',[['q','2027 by quarter'],['y','2026–2030 by year'],['l','Leverage']],'q')}</div>
        <div id="cash-c"></div></div>
    </div>`,
    n:'<b>Cash flow = Bloomberg consensus (Nov 25 2026); only the financing choices are inputs.</b> Start: liquidity $89.9B and debt $38.8B at Sep 30 2026 (Q3 release), plus consensus 4Q26 CFO ($14.8B) less capex ($37.5B). Free cash flow = consensus CFO − consensus capex. 2027 quarters follow the shape of the consensus quarterly CFO and capex, scaled to the annual consensus so the year end ties to the yearly view. Existing debt is charged 6.0%; the off-balance lease is treated as debt-like, drawn in 1Q27 and repaid evenly from 2028 at 8.26%. Interest is shown for cost and coverage only (consensus CFO already carries interest), so it is not deducted again. Own arithmetic, not a forecast.' })}

  ${sec({ t:'Sources and uses, year by year', s:'Consensus cash flow on top; new debt is the plug that keeps cash at the minimum; consensus debt in grey for reference',
    b:`<div id="cash-su"></div>
      <div class="ctls" style="margin:18px 0 10px">${seg('cash-by','How the cash moves in',[['1','4Q26E'],['2','2027E'],['3','2028E'],['4','2029E'],['5','2030E']],'2')}</div>
      <div class="cbr" id="cash-br"></div>
      <details class="tbl" style="margin-top:14px"><summary>Sources and uses — full table</summary><div class="tw" id="cash-t"></div></details>`,
    n:'Cash flow lines: Bloomberg consensus (BEst), "SPCX BBG CONSENSUS.xlsx", pulled Nov 25 2026. The consensus FCF line and the CFO and capex lines come from different contributor sets, so CFO − capex does not equal the FCF line; the plug uses CFO − capex. Maturities: 10-Q Q2 2026 note 9. Other references: J.P. Morgan models ~$330B of debt raised in 2026–2030 and positive FCF from 2029; Clear Street / Cestrian: ~$65B of liquidity at YE26 and ~5 quarters of runway at the trailing burn.' })}

  ${sec({ t:'The debt today', s:'On the balance sheet, $38.8B; off it, the new GPU lease',
    ctl:`<div class="ctls">${seg('cash-d','Show',[['s','Debt stack'],['f','9M 2026 sources & uses']],'s')}</div>`,
    b:`<div class="cols2"><div id="cash-dc"></div>
      <div><div class="pt">June 2026 bond, $25B in five tranches</div>
        <div class="tw">${table(['Matures','Coupon'], DEBT.tranches.map(t => ['Jul 15 ' + t[0], t[1].toFixed(3) + '%']))}</div>
        <ul class="pl" style="margin-top:12px">
          <li><strong>Weighted:</strong> ${DEBT.bondCoupon}% coupon, ${DEBT.bondEff}% effective, ${DEBT.bondWAM} years. Repaid the $20B bridge loan in full.</li>
          <li><strong>Saturn Funding Trust (Nov 20):</strong> ~$${num(DEBT.saturn.notes/1000)}B of notes (package ~$${num(DEBT.saturn.package/1000)}B) buy ~$${num(DEBT.saturn.gpus/1000,1)}B of Nvidia GPUs leased to SpaceX for ~5 years; A-3 class ~$25.2B at <strong>${DEBT.saturn.yieldA3}%</strong>; ${DEBT.saturn.rating}. SpaceX pays even if it does not use the chips.</li>
          <li><strong>Maturities</strong> are light until 2031: $2.4B in 2027, $2.9B in 2028, $3.4B in 2029, $3.6B in 2030.</li>
          <li><strong>Covenants:</strong> the bridge loan's 3.75× leverage test went with it; the bond limits liens (7.5% of assets) and mergers.</li>
        </ul></div></div>`,
    n:'10-Q Q2 2026 note 9 (Jun 30 split, maturities, tranche coupons) and note 17 (Valor); Q3 2026 release (Sep 30 total $38.8B, of which $12.9B related party). Saturn: Bloomberg (Nov 17, 20–21 2026), Moody\'s/KBRA via press; tranche sizes not confirmed against the offering memorandum. Dilution and related parties: see Management & ownership.' })}
  `,
  init(){
    wireSliders('cash', 'f', CASH_DRIVERS);
    $('#cash-reset').onclick = () => MODEL.resetFin();
    let view = 'q', blk = null, dview = 's', dblk = null, R = null;
    const Y = ['YE26','2027E','2028E','2029E','2030E'];
    const cfg = r => {
      if(view === 'q') return { labels:['YE26','1Q27','2Q27','3Q27','4Q27'], unit:'$B', fmt:v => (v < 0 ? '−' : '') + '$' + num(Math.abs(v),0) + 'B', rowHead:'Quarter end', type:'line', stacked:false,
        series:[ { key:'pre', label:'Liquidity before any new debt', color:C.neg, type:'line', dash:true, data:r.q27.pre.map(x => x/1000) },
                 { key:'post', label:'Liquidity with new debt', color:C.conn, type:'line', data:r.q27.post.map(x => x/1000) },
                 { key:'raise', label:'Debt raised in the quarter', color:C.fog, type:'bar', data:r.q27.raise.map(x => x/1000) } ],
        extra: c => { c.options.scales.y.grid = { color: ctx => ctx.tick.value === 0 ? '#1E2733' : '#EEF1F5' }; },
        tableNote:'Before new debt, cash runs out in ' + (r.runOut || 'no quarter of 2027') + '. The off-balance lease and any equity land in 1Q27; the 2027 maturity in 4Q27. Quarterly consensus as filed sums to CFO ' + fmtB(r.q27sum.cfo,1) + ' and capex ' + fmtB(r.q27sum.capex,1) + ' (annual: ' + fmtB(r.cfo[2],1) + ' and ' + fmtB(r.capex[2],1) + '); only its shape is used.' };
      if(view === 'y') return { labels:Y, unit:'$B', fmt:v => (v < 0 ? '−' : '') + '$' + num(Math.abs(v),0) + 'B', rowHead:'Year end', type:'bar', stacked:true,
        series:[ { key:'d', label:'Debt', color:C.steel, data:r.debt.slice(1).map(x => x/1000), stack:'d' },
                 { key:'l', label:'GPU lease (debt-like)', color:C.sky, data:r.lease.slice(1).map(x => x/1000), stack:'d' },
                 { key:'c', label:'Liquidity', color:C.pos, type:'line', stack:'c', data:r.liq.slice(1).map(x => x/1000) },
                 { key:'cb', label:'Consensus total debt', color:C.grey, type:'line', dash:true, stack:'cb', data:CONS.tot.debt.slice(1).map(x => x/1000) } ],
        tableNote:'Debt and liquidity: our plug on the consensus cash flow. Grey: Bloomberg consensus total debt (its own financing assumptions).' };
      return { labels:Y.slice(1), unit:'×', fmt:v => num(v,1) + '×', rowHead:'Year', type:'bar', stacked:false,
        series:[ { key:'lev', label:'Debt (incl. lease) ÷ consensus EBITDA', color:C.steel, data:r.lev.slice(2) },
                 { key:'cov', label:'Consensus EBITDA ÷ interest', color:C.sky, type:'line', data:r.cover.slice(2) } ],
        tableNote:'Rough marker: investment-grade issuers in capital-heavy sectors tend to sit below ~3× debt/EBITDA; the agencies also weigh the off-balance lease as debt. Our marker, not a covenant.' };
    };
    const reset = { stacked:false, total:false, tableNote:'', extra:null };
    pills('#cash-v', v => { view = v; blk.set({ ...reset, ...cfg(R) }); });

    const dcfg = () => dview === 's'
      ? { labels:[...DEBT.stack.map(r => r[0]), 'Saturn GPU lease (off balance)'], horizontal:true, unit:'$B', fmt:v => '$' + num(v,1) + 'B', rowHead:'Instrument',
          series:[ { key:'on', label:'On balance sheet (Jun 30)', color:C.steel, data:[...DEBT.stack.map(r => r[1]/1000), null], stack:'a' },
                   { key:'off', label:'Off balance sheet (Nov 2026)', color:C.sky, data:[null,null,null,null, DEBT.saturn.notes/1000], stack:'a' } ], stacked:true,
          tableNote:DEBT.stack.filter(r => r[2]).map(r => '<b>' + r[0] + '</b>: ' + r[2]).join(' · ') }
      : (() => { const f = FUND.slice().sort((a,b) => b[1]-a[1]); return { labels:f.map(r => r[0]), horizontal:true, unit:'$M', fmt:v => usd(v), rowHead:'Item', stacked:true,
          series:[ { key:'in', label:'Source', color:C.steel, data:f.map(r => r[1] > 0 ? r[1] : null), stack:'a' },
                   { key:'out', label:'Use', color:C.neg, data:f.map(r => r[1] < 0 ? r[1] : null), stack:'a' } ],
          tableNote:'9M 2026 cash flow statement. They bought back $4.4B of stock while issuing $8.3B and burning $35B, and paid $1.15B premium + $1.5B book loss to retire debt early.' }; })();
    dblk = chartBlock($('#cash-dc'), dcfg());
    pills('#cash-d', v => { dview = v; dblk.set({ tableNote:'', ...dcfg() }); });

    const mu = s => '<span style="color:var(--mu)">' + s + '</span>';
    let suBlk = null, brY = 2;
    /* Bridge: opening liquidity → each flow → closing liquidity, as horizontal bars on one scale */
    const drawBridge = r => {
      const i = brY, open = i === 1 ? DEBT.liquidity : r.liq[i-1], per = i === 1 ? '4Q26E' : MYEARS[i];
      const steps = [ ['Cash from operations', r.cfo[i]], ['Capex', -r.capex[i]], ['Debt maturities', -(r.matur[i] || 0)],
        ['GPU lease drawn', r.leaseIn[i] || 0], ['GPU lease repaid', -(r.leaseOut[i] || 0)], ['Equity raised', r.equityIn[i] || 0], ['New debt raised', r.newDebt[i] || 0] ]
        .filter(s => Math.abs(s[1]) >= 1);
      let run = open; const pts = [open];
      steps.forEach(s => { run += s[1]; pts.push(run); });
      const lo = Math.min(0, ...pts), hi = Math.max(...pts), span = hi - lo || 1, X = v => ((v - lo) / span * 100).toFixed(2) + '%';
      const bar = (a, b, cls) => `<div class="cbr-bar ${cls}" style="left:${X(Math.min(a,b))};width:calc(${X(Math.max(a,b))} - ${X(Math.min(a,b))})"></div>`;
      const row = (lab, val, a, b, cls, bold) => `<div class="cbr-r${bold ? ' cbr-tot' : ''}"><div class="cbr-l">${lab}</div><div class="cbr-t">${lo < 0 ? `<div class="cbr-zero" style="left:${X(0)}"></div>` : ''}${bar(a, b, cls)}</div><div class="cbr-v ${cls}">${(val < 0 ? '−' : cls === 'up' ? '+' : '') + '$' + num(Math.abs(val) / 1000, 1) + 'B'}</div></div>`;
      let h = row((i === 1 ? 'Liquidity, Sep 30 2026' : 'Liquidity, start of ' + per.slice(0,4)), open, lo < 0 ? 0 : lo, open, 'tot', true);
      run = open;
      steps.forEach(([l, v]) => { h += row(l, v, run, run + v, v >= 0 ? 'up' : 'dn'); run += v; });
      h += row('Liquidity, end of ' + per, run, lo < 0 ? 0 : lo, run, 'tot', true);
      $('#cash-br').innerHTML = h + `<div class="cbr-n">${per}: consensus free cash flow ${fmtB(r.fcf[i], 1)}; new debt needed ${fmtB(r.newDebt[i] || 0, 1)} to keep at least ${fmtB(MODEL.st.f.minCash, 0)} of cash.</div>`;
    };
    pills('#cash-by', v => { brY = +v; drawBridge(R); });
    MODEL.on((o, st) => {
      const r = R = cashFinance(st.f);
      $('#cash-tiles').innerHTML =
        tile('Liquidity · Sep 30', usd(BS.liquidity), 'Debt ' + usd(BS.debt) + ' · net cash ' + usd(BS.liquidity - BS.debt)) +
        tile('Liquidity at YE26', fmtB(r.liq[1],0), 'Consensus 4Q26 free cash flow ' + fmtB(r.fcf[1],1)) +
        tile('New debt needed 2027–30', fmtB(r.cumNewDebt,0), 'Of which 2027: ' + fmtB(r.newDebt[2],0) + ' · consensus debt proceeds ' + fmtB(r.consProceeds,0)) +
        tile('Peak debt ÷ EBITDA', num(r.peakLev,1) + '×', 'Incl. the GPU lease · ' + r.peakYear + ' · consensus EBITDA');
      $('#cash-res').innerHTML = tile('Free cash flow 2027', fmtB(r.fcf[2],0), 'Consensus CFO − capex') +
        tile('Cash runs out (no new debt)', r.runOut || 'Not in 2027', 'Quarter liquidity turns negative') +
        tile('Net interest 2027', fmtB(r.netInt[2],1), 'On this debt path; cost and coverage only');
      const c = cfg(r); if(!blk) blk = chartBlock($('#cash-c'), c); else blk.set({ ...reset, ...c });
      const B = x => x == null || isNaN(x) ? '—' : num(x/1000,1), cols = [1,2,3,4,5];
      const rows = [
        ['Cash from operations (consensus)', cols.map(i => B(r.cfo[i]))], ['Capex (consensus)', cols.map(i => B(-r.capex[i]))],
        ['<b>Free cash flow</b>', cols.map(i => '<b>' + B(r.fcf[i]) + '</b>')],
        ['Debt maturities', cols.map(i => B(-r.matur[i]))], ['GPU lease drawn / (repaid)', cols.map(i => B(r.leaseIn[i] - r.leaseOut[i]))],
        ['Equity raised', cols.map(i => B(r.equityIn[i]))], ['<b>New debt needed</b>', cols.map(i => '<b>' + B(r.newDebt[i]) + '</b>')],
        ['Interest expense', cols.map(i => i === 1 ? '—' : B(-r.intExp[i]))], ['Interest income', cols.map(i => i === 1 ? '—' : B(r.intInc[i]))],
        ['Liquidity, year end', cols.map(i => B(r.liq[i]))], ['Debt + lease, year end', cols.map(i => B(r.debt[i] + r.lease[i]))],
        ['Net debt (cash)', cols.map(i => B(r.netDebt[i]))], ['Debt ÷ consensus EBITDA', cols.map(i => num(r.lev[i],1) + '×')],
        ['Consensus EBITDA ÷ interest', cols.map(i => i === 1 ? '—' : num(r.cover[i],1) + '×')],
        [mu('Consensus: FCF line'), cols.map(i => mu(i === 1 ? '—' : B(CONS.tot.fcf[i])))],
        [mu('Consensus: debt proceeds'), cols.map(i => mu(i === 1 ? '—' : B(CONS.tot.debtProceeds[i])))],
        [mu('Consensus: total debt, year end'), cols.map(i => mu(B(CONS.tot.debt[i])))] ];
      $('#cash-t').innerHTML = table(['$B', '4Q26E', ...cols.slice(1).map(i => MYEARS[i])], rows.map(([l, a]) => [l, ...a]), new Set([1,2,3,4,5]));
      /* Visual: sources up, uses down, liquidity as a line; then a bridge for one period */
      const PL = ['4Q26E', ...cols.slice(1).map(i => MYEARS[i])], b$ = x => (x || 0) / 1000;
      const suCfg = { labels:PL, unit:'$B', fmt:v => (v < 0 ? '−' : '') + '$' + num(Math.abs(v), 0) + 'B', rowHead:'Period', type:'bar', stacked:true,
        tableNote:'Above zero: where the cash comes from. Below zero: where it goes. Line: liquidity at the end of each period. New debt is the plug that keeps liquidity at the minimum you set.',
        series:[ { key:'cfo', label:'Cash from operations', color:C.pos, data:cols.map(i => b$(r.cfo[i])), stack:'s' },
                 { key:'nd',  label:'New debt raised', color:C.steel, data:cols.map(i => b$(r.newDebt[i])), stack:'s' },
                 { key:'li',  label:'GPU lease drawn', color:C.sky, data:cols.map(i => r.leaseIn[i] ? b$(r.leaseIn[i]) : null), stack:'s' },
                 { key:'eq',  label:'Equity raised', color:C.space, data:cols.map(i => r.equityIn[i] ? b$(r.equityIn[i]) : null), stack:'s' },
                 { key:'cx',  label:'Capex', color:C.neg, data:cols.map(i => -b$(r.capex[i])), stack:'s' },
                 { key:'mt',  label:'Debt maturities', color:C.grey, data:cols.map(i => r.matur[i] ? -b$(r.matur[i]) : null), stack:'s' },
                 { key:'lo',  label:'GPU lease repaid', color:C.fog, data:cols.map(i => r.leaseOut[i] ? -b$(r.leaseOut[i]) : null), stack:'s' },
                 { key:'lq',  label:'Liquidity, period end', color:C.si, type:'line', stack:'lq', data:cols.map(i => b$(r.liq[i])) } ] };
      if(!suBlk) suBlk = chartBlock($('#cash-su'), suCfg); else suBlk.set({ ...reset, ...suCfg });
      drawBridge(r);
    });
  }
});

/* ───── view: val ───── */
/* Valuation — deliberately simple (SAB, Nov 25 2026): pick a year, set revenue, net margin and a P/E.
   Net income = revenue × net margin · market cap = net income × P/E · price = market cap ÷ consensus diluted shares of that year.
   Defaults = Bloomberg consensus for the year picked (CONS.tot, pulled Nov 25 2026). One chart: your case vs consensus. */
const VAL_YEARS = [1,2,3,4,5];   // MYEARS index: 2026E…2030E
const VAL_PE0 = 20;              // default multiple — J.P. Morgan values SpaceX at ~20× 2028E GAAP EPS (Oct 21 2026)

registerView({ id:'val',
  html: `
  ${sec({ t:'What is it worth?', s:'Pick the year, then set three numbers: revenue, net margin and the P/E the market pays. Starts at the Bloomberg consensus',
    ctl:`<div class="ctls">${seg('val-y','Valuation year', VAL_YEARS.map(i => [String(i), MYEARS[i]]), '3')}</div>`,
    b:`<div class="calc">
      <div class="inp">
        <label><div class="rv">Revenue <b id="val-rev-v"></b></div><input type="range" id="val-rev" step="1"><span class="h" id="val-rev-h"></span></label>
        <label><div class="rv">Net margin <b id="val-nm-v"></b></div><input type="range" id="val-nm" min="-10" max="60" step="0.1"><span class="h" id="val-nm-h"></span></label>
        <label><div class="rv">P/E multiple <b id="val-pe-v"></b></div><input type="range" id="val-pe" min="5" max="80" step="1"><span class="h" id="val-pe-h"></span></label>
        <button class="fb" id="val-reset" style="align-self:flex-start;border:1px solid var(--bdr);border-radius:8px;padding:6px 10px">Reset to consensus</button>
      </div>
      <div>
        <div class="vbig" id="val-tiles"></div>
        <div class="veq" id="val-eq"></div>
        <div id="val-c"></div>
      </div>
    </div>`,
    n:'Defaults: Bloomberg consensus (BEst) for the year picked — total revenue, net income ÷ revenue, and diluted shares — "SPCX BBG CONSENSUS.xlsx", pulled Nov 25 2026. The default P/E is 20×, the multiple J.P. Morgan applies to 2028E GAAP EPS (Oct 21 2026); Wells Fargo uses 30× 2028E EPS. Price ' + PRICE.date + ' close. The value is at the end of the year picked, not discounted to today; the annual return shows what it implies from today’s price. Own arithmetic, not a forecast.' })}

  ${sec({ t:'Street price targets', s:'All from banks that took part in, or bid for, the IPO; use them for mechanics, not as a price',
    b:`<div class="tw" id="val-st"></div>`,
    n:'J.P. Morgan Oct 21 2026 ($225 Jul 7 → $240 Aug 5 → $500); other banks from their own initiation and update notes (dates in the table). Price ' + PRICE.date + ' close, ' + PRICE.src + '.' })}
  `,
  init(){
    const T = CONS.tot, px = PRICE.px, mcapNow = px * PRICE.sharesOut;   // $M
    const st = { y:3, rev:0, nm:0, pe:VAL_PE0 };
    const consAt = y => ({ rev:T.rev[y], nm:T.ni[y] / T.rev[y] * 100, ni:T.ni[y], sh:T.shares[y] });
    const setYear = y => { const c = consAt(y); st.y = y; st.rev = Math.round(c.rev / 1000); st.nm = Math.round(c.nm * 10) / 10;
      const r = $('#val-rev'); r.min = Math.max(10, Math.round(c.rev / 1000 * 0.3)); r.max = Math.round(c.rev / 1000 * 2); r.step = 1; };
    const T$ = m => Math.abs(m) >= 1e6 ? (m < 0 ? '−' : '') + '$' + num(Math.abs(m) / 1e6, 2) + 'T' : fmtB(m, 0);
    let blk = null;
    const draw = () => {
      const y = st.y, c = consAt(y), yr = MYEARS[y], yrs = (2025 + y) + 1 - (2026 + 11/12);   // late Nov 2026 → end of the year picked
      const ni = st.rev * 1000 * st.nm / 100, mcap = ni * st.pe, price = mcap / c.sh;
      const consMcap = c.ni * st.pe, consPx = consMcap / c.sh;
      const ret = price > 0 ? price / px - 1 : null, cagr = price > 0 && yrs > 0.1 ? Math.pow(price / px, 1 / yrs) - 1 : null;
      $('#val-rev-v').textContent = '$' + num(st.rev) + 'B';
      $('#val-nm-v').textContent = num(st.nm, 1) + '%';
      $('#val-pe-v').textContent = num(st.pe) + '×';
      const dRev = st.rev * 1000 / c.rev - 1;
      $('#val-rev-h').textContent = 'Consensus ' + yr + ': ' + fmtB(c.rev, 0) + (Math.abs(dRev) > 0.004 ? ' · yours ' + pctS(dRev) : '');
      $('#val-nm-h').textContent = 'Consensus ' + yr + ': ' + num(c.nm, 1) + '% (net income ' + fmtB(c.ni, 0) + ')';
      $('#val-pe-h').textContent = 'Today’s market cap is ' + num(mcapNow / c.ni, 1) + '× consensus ' + yr + ' net income';
      ['rev','nm','pe'].forEach(k => { const el = $('#val-' + k); if(+el.value !== st[k]) el.value = st[k]; });
      $('#val-tiles').innerHTML =
        tile('Net income ' + yr, fmtB(ni, 0), 'Revenue × ' + num(st.nm, 1) + '% margin') +
        tile('Market cap', T$(mcap), 'Net income × ' + num(st.pe) + '× P/E') +
        tile('Price per share', price > 0 ? '$' + num(price, 0) : '—', '÷ ' + num(c.sh / 1000, 2) + 'B diluted shares (consensus)') +
        tile('vs today’s $' + num(px, 2), ret == null ? '—' : pctS(ret), cagr == null ? 'Value at the end of ' + yr.slice(0,4) : num(cagr * 100, 1) + '% a year to Dec ' + yr.slice(0,4));
      $('#val-eq').innerHTML = `<b>$${num(st.rev)}B</b> revenue × <b>${num(st.nm,1)}%</b> net margin = <b>${fmtB(ni,0)}</b> net income × <b>${num(st.pe)}×</b> = <b>${T$(mcap)}</b> market cap ÷ <b>${num(c.sh/1000,2)}B</b> shares = <b>${price > 0 ? '$' + num(price,0) : '—'}</b> per share.<br>
        Consensus at the same ${num(st.pe)}×: ${fmtB(c.ni,0)} net income → ${T$(consMcap)} → <b>$${num(consPx,0)}</b> per share. Today: ${T$(mcapNow)} market cap at $${num(px,2)}.`;
      const L = MYEARS, at = (v, i) => i === y ? v : null;
      const cfg = { labels:L, unit:'$B', fmt:v => (v < 0 ? '−' : '') + '$' + num(Math.abs(v), 0) + 'B', rowHead:'Year', type:'bar', stacked:false,
        tableNote:'Grey: Bloomberg consensus for every year (2025 reported). Blue: your case, in the year picked (' + yr + ').',
        extra: ch => { ch.options.datasets = { bar:{ skipNull:true } }; },
        series:[ { key:'cr', label:'Revenue — consensus', color:C.grey, data:T.rev.map(v => v / 1000) },
                 { key:'yr', label:'Revenue — your case', color:C.deep, data:L.map((_, i) => at(st.rev, i)) },
                 { key:'cn', label:'Net income — consensus', color:C.fog, data:T.ni.map(v => v / 1000) },
                 { key:'yn', label:'Net income — your case', color:C.sky, data:L.map((_, i) => at(ni / 1000, i)) } ] };
      if(!blk) blk = chartBlock($('#val-c'), cfg); else blk.set(cfg);
    };
    setYear(st.y);
    pills('#val-y', v => { setYear(+v); draw(); });
    $('#val-rev').oninput = e => { st.rev = +e.target.value; draw(); };
    $('#val-nm').oninput = e => { st.nm = +e.target.value; draw(); };
    $('#val-pe').oninput = e => { st.pe = +e.target.value; draw(); };
    $('#val-reset').onclick = () => { setYear(st.y); st.pe = VAL_PE0; draw(); };
    draw();
    const street = STREET.map(s => ({ b:s.b, d:s.d, r:s.r, pt:s.pt, m:s.m })).sort((a, b) => b.pt - a.pt);
    $('#val-st').innerHTML = table(['Bank','Date','Rating','Target','vs price','Method'], street.map(s => [s.b, s.d, s.r, '$' + s.pt, pctS(s.pt / px - 1), s.m]));
  }
});

/* ───── view: si ───── */
/* AI & compute (SI segment) — the revenue is real, so is the concentration */
registerView({ id:'si',
  html: `
  <div class="ov-kpis mx-kpis">
    ${tile('SI revenue · 9M26', usd(SI.total[1]), '<span class="up">+380%</span>; 40% of group revenue')}
    ${tile('Nameplate compute', SI.gw[1] + ' GW', 'From ' + SI.gw[0] + ' GW; plan: 13 GW by end-2027')}
    ${tile('Backlog', usd(SI.backlog,0), '~' + usd(SI.backlog12m,0) + ' expected within 12 months')}
    ${tile('Largest single client', (SI.custB3Q*100).toFixed(1) + '%', 'Customer B (SI only), of 3Q26 group revenue; 19.5% in 2Q26 (10-Q)')}
  </div>

  ${sec({ t:'Revenue, spend and profit', s:'Nine months against nine months. X advertising fell; rented compute is almost all the growth',
    ctl:`<div class="ctls">${seg('si-m','Metric',[['rev','Revenue'],['capex','Capex'],['ebitda','Adj. EBITDA']],'rev')}</div>`,
    b:`<div id="si-c"></div>`,
    n:'Q3 2026 release, $M; Cursor revenue from the Q3 call. SI capex was 83% of all company capex in 9M26. Cursor (acquired Aug 2026) added $608M of revenue to Sep 30.' })}

  ${sec({ t:'What customers pay per megawatt', s:'The premium is for build speed, the most imitable of the advantages',
    b:`<div id="si-p"></div>`,
    n:'Deutsche Bank (Jul 2026), estimates: ~$31M/MW Anthropic, ~$50M/MW Google vs ~$10–11M/MW other neoclouds; DB models normalisation to ~$10M/MW after Vera Rubin. Q3 2026 call: pricing is "tracking slightly above the high end of the $30 to $50 per watt range" (CFO); short-term contracts are "renewing at higher dollars per watt, not lower" (Musk).' })}

  ${sec({ t:'If the price per megawatt normalises', s:'Contracts are cancellable on 90 days; 2027 commitments are not ($25.6B, of which ~$19.6B is the EchoStar spectrum purchase)',
    b:`<div class="calc">
      <div class="inp">
        <label><div class="rv">Capacity rented to third parties <b id="si-g-v"></b></div><input type="range" id="si-g" min="0.5" max="6.5" step="0.05" value="0.85"><span class="h">GW; today ~50% of 1.7 GW (Musk: "50/50, more or less")</span></label>
        <label><div class="rv">Price per MW per year <b id="si-p-v"></b></div><input type="range" id="si-pr" min="5" max="60" step="1" value="31"><span class="h">$M; Anthropic ~31 · Google ~50 · neoclouds ~10–11</span></label>
      </div>
      <div><div class="res" id="si-res"></div><div id="si-r"></div></div>
    </div>`,
    n:'Our arithmetic, not a forecast: GW × 1,000 × $M/MW. At the defaults it reproduces the ~$2.3B/month run-rate of the three contracts. Commitments: Q3 2026 10-Q (2027: $25.6B, incl. the EchoStar spectrum purchase, ~$19.6B in stock and debt payoff, closing expected Nov 2027 per the 424B4). The comparison uses the ~$6.0B left after spectrum (our split).' })}

  ${sec({ t:'Contract terms that matter', s:'Anthropic is in the 424B4; the Google and Reflection AI terms are not in a SpaceX filing',
    b:`<div class="cols2"><div class="tw">${table(['Client','$ / month','Capacity','Runs to','Source'], CONTRACTS.map(c => [c.k, usd(c.perMonth), c.gpus + (c.mw ? ' · ~' + c.mw + ' MW (DB est.)' : ''), c.end, c.src]))}</div>
      <ul class="pl">
        <li><strong>Either party</strong> may terminate on 90 days’ notice after an initial ramp period (10-Q). For Google the exit right starts after Dec 31 2026 (Needham).</li>
        <li><strong>Short contracts at ~spot are a choice:</strong> "our approach is to rent at effectively the spot market rate" (Musk). Revenue follows the market both ways.</li>
        <li><strong>Google had a Sep 30 2026 delivery deadline</strong>, with a right to terminate or pay less after a month’s grace (Needham, Deutsche Bank). Whether it was met is not disclosed.</li>
        <li><strong>Our read — obsolescence sits in GPUs, not buildings:</strong> Colossus I (~100k H100, ~130 MW, sell-side estimates) backs the Anthropic contract to 2029.</li>
      </ul></div>`,
    n:'424B4 (Anthropic contract); Q3 2026 10-Q (90-day termination); Needham and Deutsche Bank, Jul 2026 (Google and Reflection AI terms, Google deadline); Q3 2026 call (Musk quote; Terafab test chip "approximately May or June of next year", volume production "around Q3 of 2028" at Gibbons Creek); UBS (Terafab capex ~$225B 2026–31).' })}
  `,
  init(){
    const L = ['9M 2025','9M 2026'];
    const M = {
      rev:{ unit:'$M', fmt:v => usd(v), stacked:true, total:true, series:[
            { key:'i', label:'Solutions & infrastructure', color:C.si, data:SI.infra, stack:'a' },
            { key:'a', label:'X advertising', color:C.grey, data:SI.ads, stack:'a' } ] },
      capex:{ unit:'$M', fmt:v => usd(v), series:[ { key:'c', label:'SI capex', color:C.si, data:SI.capex }, { key:'r', label:'SI R&D', color:C.steel, data:SI.rd } ] },
      ebitda:{ unit:'$M', fmt:v => usd(v), series:[ { key:'e', label:'SI adj. EBITDA', color:C.si, data:SI.ebitda } ],
               note:'Operating income was still ' + usd(IS9M.opinc.si[1]) + ' after depreciation of GPUs and buildings.' }
    };
    const mk = k => ({ labels:L, rowHead:'Period', height:'s', ...M[k], tableNote:M[k].note || '' });
    const blk = chartBlock($('#si-c'), mk('rev'));
    pills('#si-m', v => blk.set({ stacked:false, total:false, ...mk(v) }));

    chartBlock($('#si-p'), { labels:PERMW.map(r => r[0]), horizontal:true, height:'s', unit:'$M per MW per year', fmt:v => '$' + num(v,1) + 'M', rowHead:'Contract',
      series:[ { key:'p', label:'Price per MW per year', color:C.si, data:PERMW.map(r => r[1]) } ],
      tableNote:'Anthropic check: $1.25B × 12 ÷ ~480 MW ≈ $31M/MW. Clear Street models $33M → $10M/MW by 2030 while building 13.35 GW.' });

    let blk2 = null;
    const run = () => {
      const g = +$('#si-g').value, p = +$('#si-pr').value; const rev = g * 1000 * p, fx = RUN.fixed2027 - RUN.spectrum2027;   // $M per year; fx = 2027 commitments ex-spectrum
      $('#si-g-v').textContent = num(g,2) + ' GW'; $('#si-p-v').textContent = '$' + p + 'M';
      $('#si-res').innerHTML = tile('Annual rental revenue', usd(rev), usd(rev/12) + ' a month') +
        tile('2027 commitments ex-spectrum', usd(fx), 'Of ' + usd(RUN.fixed2027) + ' non-cancellable (Q3 10-Q)') +
        tile('Cover', (rev / fx).toFixed(1) + '×', 'Revenue ÷ commitments ex-spectrum');
      const cfg = { labels:['At ~$10M/MW','At your price','2027 commitments ex-spectrum'], unit:'$M per year', fmt:v => usd(v), rowHead:'', height:'s',
        series:[ { key:'r', label:'$ per year', color:C.si, data:[g*1000*10, rev, fx] } ] };
      if(!blk2) blk2 = chartBlock($('#si-r'), cfg); else blk2.set(cfg);
    };
    $('#si-g').oninput = run; $('#si-pr').oninput = run; run();
  }
});

/* ───── view: ship ───── */
/* Starship & launch — the variable that decides everything */
registerView({ id:'ship',
  html: `
  <div class="ov-kpis mx-kpis">
    ${tile('Launches · 9M26', SPACE.launches[1], '<span class="dn">−12%</span> vs ' + SPACE.launches[0] + ' in 9M25')}
    ${tile('Mass to orbit · 9M26', num(SPACE.massT[1]) + ' t', '<span class="dn">−7%</span> vs ' + num(SPACE.massT[0]) + ' t')}
    ${tile('Space adj. EBITDA · 9M26', usd(SPACE.ebitda[1]), 'From +' + usd(SPACE.ebitda[0]) + '; Starship R&D up')}
    ${tile('Starship reached orbit', 'Flight 14', 'Sep 2026 · 26 V3 Starlink satellites')}
  </div>

  ${sec({ t:'Where Starship stands', s:'The cost estimates assume steps 2–4. None is done yet',
    b:`<div>
      <div class="st"><b>1 · Reach orbit</b><span><span class="tag ok">Done</span></span><span>Flight 14, Sep 2026, 26 V3 satellites (Q3 release). One RVac engine failed on ascent (Wells Fargo).</span></div>
      <div class="st"><b>2 · Recover the booster</b><span><span class="tag open">Lost on Flight 15</span></span><span>Super Heavy had been caught three times before, but on Flight 15 (Nov 13–14 2026) Booster 22 called off the catch, diverted to the Gulf and was destroyed. Musk: the engines slightly underperformed, leaving too little propellant. <span class="tag n">Press</span> NASASpaceFlight, Aviation Week; not a company disclosure.</span></div>
      <div class="st"><b>3 · Recover the ship</b><span><span class="tag ok">Done</span></span><span><strong>Caught on Flight 15, Nov 14 2026</strong> — the first ship catch. Management wants to re-fly the same ship by early 2027, then cut turnaround time and cost. <span class="tag n">Sell-side</span> J.P. Morgan Key Investor FAQs (Nov 2026); not yet in a company filing or call.</span></div>
      <div class="st"><b>4 · Rapid re-flight</b><span><span class="tag wait">Pending</span></span><span>Target: "weekly at some point in the first half of next year", then "twice weekly or maybe even more frequently" (Musk, Q3 call). Actual gap Flight 13 → 14: ~9 weeks.</span></div>
    </div>`,
    n:'Sources: Q3 2026 release and call transcript (Oct 20 2026); Wells Fargo (Flight 14); J.P. Morgan Key Investor FAQs, Nov 2026 (ship catch, re-flight target); NASASpaceFlight and Aviation Week (booster loss, press). FAA raised the Starship cap from 5 to 25 launches a year (424B4, Clear Street). Our note: launches are public and FAA-licensed, so progress can be checked without the company.' })}

  ${sec({ t:'Cost per kilogram to orbit', s:'Each rung is a reuse milestone, so delay postpones the case in jumps, not gradually',
    b:`<div id="ship-k"></div>`,
    n:'Starship rungs: Deutsche Bank estimates (Jul 2026), not disclosures. Falcon 9 today: the banks disagree (UBS ~$1,000/kg, Barclays ~$3,182/kg). Dashed line: ~$100/kg, the level Clear Street reads in the S-1 as needed for orbital compute.' })}

  ${sec({ t:'Spending more, flying less', s:'Nine months against nine months',
    ctl:`<div class="ctls">${seg('ship-m','Metric',[['n','Launches'],['t','Mass to orbit'],['e','Space EBITDA & R&D']],'n')}</div>`,
    b:`<div id="ship-c"></div>`,
    n:'Q3 2026 release. Q3 alone had 35 launches vs 46 that Clear Street estimated. Space segment Q3 adj. EBITDA was +$357M, which hid the nine-month swing.' })}

  ${sec({ t:'Falcon is being retired on a schedule', s:'If Starship slips materially, there is a launch-supply gap',
    b:`<ul class="pl">
      <li><strong>SpaceX is turning away</strong> dedicated Falcon 9 customers beyond 2028 and stopped making some non-reusable parts (Bloomberg report, press).</li>
      <li><strong>The dates vary by source:</strong> Needham — rideshare acceptance slows from 2029, possible Falcon 9 retirement; UBS — Falcon off around 2031, no new boosters.</li>
      <li><strong>UBS's Starship model</strong> assumes 4 → 32 → 141 → 1,558 flights between 2026 and 2031.</li>
    </ul>`,
    n:'Needham and UBS initiations (Jul 7 2026); Bloomberg ("SpaceX Turns Away Falcon Customers in Major Bet on Starship"). Same gap, different opening dates.' })}
  `,
  init(){
    const L = ['Falcon 9 · Barclays', 'Falcon 9 · UBS', ...LADDER.map(r => 'Starship · ' + r.k)];
    const line100 = { id:'ship100', afterDatasetsDraw(c){ const x = c.scales.x.getPixelForValue(ORBIT_KG_NEEDED), a = c.chartArea, g = c.ctx;
      if(x < a.left || x > a.right) return; g.save(); g.strokeStyle = '#DC2626'; g.setLineDash([4,4]); g.beginPath(); g.moveTo(x, a.top); g.lineTo(x, a.bottom); g.stroke();
      g.setLineDash([]); g.fillStyle = '#DC2626'; g.font = '600 10.5px Inter'; g.fillText('~$100/kg needed', x + 5, a.top + 10); g.restore(); } };
    chartBlock($('#ship-k'), { labels:L, horizontal:true, log:true, unit:'$/kg', fmt:v => '$' + num(v), rowHead:'Vehicle / scenario',
      series:[ { key:'f9', label:'Falcon 9 today', color:C.grey, data:[F9_KG[1][1], F9_KG[0][1], null, null, null, null] },
               { key:'ss', label:'Starship (Deutsche Bank)', color:C.conn, data:[null, null, ...LADDER.map(r => r.kg)] } ],
      tableNote:'Starship cost per flight / payload: ' + LADDER.map(r => r.k + ' ~$' + r.cost + 'M / ' + r.t + 't').join(' · ') + '. The 424B4’s ~$2,700/kg (citing NASA) is Falcon 9’s first version in 2010, not today (UBS p.21). Falcon Heavy: $1,520/kg (Barclays).',
      extra: c => { c.plugins = [line100]; c.options.datasets = { bar:{ skipNull:true } }; c.options.scales.x.ticks = { callback: v => [10,100,1000,10000].includes(v) ? '$' + num(v) : '' }; } });

    const L2 = ['9M 2025','9M 2026'];
    const M = {
      n:{ unit:'launches', fmt:v => num(v), stacked:true, total:true, series:[
          { key:'i', label:'Internal (Starlink)', color:C.conn, data:SPACE.internal, stack:'a' },
          { key:'c', label:'Customer', color:C.space, data:SPACE.customer, stack:'a' } ] },
      t:{ unit:'tonnes', fmt:v => num(v) + ' t', series:[ { key:'m', label:'Mass to orbit', color:C.conn, data:SPACE.massT } ] },
      e:{ unit:'$M', fmt:v => usd(v), series:[
          { key:'e', label:'Space adj. EBITDA', color:C.space, data:SPACE.ebitda },
          { key:'r', label:'Starship R&D', color:C.si, data:SPACE.starshipRD } ] }
    };
    const blk = chartBlock($('#ship-c'), { labels:L2, rowHead:'Period', height:'s', ...M.n });
    pills('#ship-m', v => blk.set({ stacked:false, total:false, ...M[v] }));
  }
});

/* ───── view: lch ───── */
/* Launch & mass to orbit — SpaceX against every other launcher, private years included (data: js/data-launch.js) */
(function(){
  const Y = LCH_YEARS, iY = y => Y.indexOf(y);
  const sumAt = (obj, i, keys) => keys.reduce((a, k) => a + (obj[k][i] || 0), 0);
  const KEYS = LCH_GROUPS.map(g => g[0]);
  const NOSHUT = KEYS.filter(k => k !== 'Shuttle');
  const spx = (o, i) => o['SpX-Falcon'][i] + o['SpX-Starship'][i];
  const i26 = iY(2026), CN0 = LCH_SPX_CONS, j26 = CN0.years.indexOf(2026);
  const LBL = Y.map(y => y === 2026 ? '2026E' : String(y));

  /* 2026E — launches: SpaceX = Bloomberg consensus total (Starship = the 4 already flown, Falcon = the rest);
     everyone else = flown Jan 1–Nov 30 × 12/11. Mass: SpaceX = consensus; everyone else = catalogued Jan–Jun × 2. */
  const N26 = {}, T26 = {};
  KEYS.forEach(k => { N26[k] = Math.round(LCH.N_ALL[k][i26] * 12 / 11); T26[k] = +(LCH.T_H1[k][i26] * 2).toFixed(1); });
  N26['SpX-Starship'] = LCH.N_ALL['SpX-Starship'][i26];
  N26['SpX-Falcon'] = Math.round(CN0.total[j26]) - N26['SpX-Starship'];
  T26['SpX-Falcon'] = Math.round(CN0.massT[j26]); T26['SpX-Starship'] = 0;
  const NV = {}, TV = {};
  KEYS.forEach(k => { NV[k] = LCH.N_ALL[k].map((v, i) => i === i26 ? N26[k] : v); TV[k] = LCH.T_ALL[k].map((v, i) => i === i26 ? T26[k] : v); });

  /* Fade the estimate year(s) on every bar series — a plugin, so it survives legend toggles and redraws */
  const fadeEst = { id:'lchFade', beforeUpdate(ch){ const L = ch.data.labels; ch.data.datasets.forEach(d => {
    if(d.type === 'line') return; const base = (Array.isArray(d.backgroundColor) ? d.backgroundColor[0] : d.backgroundColor).slice(0, 7);
    d.backgroundColor = L.map(l => /E$/.test(l) ? base + '66' : base); }); } };

  registerView({ id:'lch',
    html: `
    ${sec({ t:'Launches per year, SpaceX against everyone else', s:'Every orbital launch attempt in the world since Falcon 1, counted the same way for every provider',
      ctl:`<div class="ctls">${seg('lch-nm','Show',[['n','Launches'],['p','Share of world']],'n')}</div>`,
      b:`<div id="lch-n"></div>`,
      n:'Jonathan McDowell, General Catalog of Artificial Space Objects (GCAT), downloaded Dec 1 2026. Orbital and deep-space attempts, failures included, plus Starship flight tests, because that is how SpaceX counts (it reproduces SpaceX’s reported 98 / 138 / 170 exactly). SpaceX before 2023 (the private years) is the same public record. <b>2026E</b> (faded): SpaceX = Bloomberg consensus, 154 (132 flown to Nov 30); everyone else = launches flown to Nov 30 scaled to twelve months. Drag to zoom, double-click to reset; click a provider to hide it.' })}

    ${sec({ t:'Mass to orbit per year', s:'Tonnes of payload delivered — where the gap is far wider than in launch counts',
      ctl:`<div class="ctls">${seg('lch-mm','Show',[['t','Tonnes'],['p','Share of world']],'t')}</div>`,
      b:`<div id="lch-m"></div>`,
      n:'GCAT: catalogued launch mass of every payload on successful launches. Matches SpaceX’s reported mass to orbit within ±4% for 2023–25 and 1H26. <b>2026E</b> (faded): SpaceX = Bloomberg consensus, 2,222 t (1,517 t reported to Sep 30); everyone else = Jan–Jun 2026 doubled, because the catalogue has payload masses only through June 2026. Starship test payloads carry no catalogued mass. Space Shuttle hidden by default and left out of shares: its mass includes the ~100 t orbiter. China’s military payloads are often estimated by McDowell.' })}

    ${sec({ t:'SpaceX: what it reported and what consensus expects', s:'2027 is the year consensus puts Starship to work: ~6x the tonnes of 2026 on ~30% more launches',
      ctl:`<div class="ctls">${seg('lch-sm','Metric',[['n','Launches'],['t','Mass to orbit']],'n')}${seg('lch-ss','Scale',[['lin','Linear'],['log','Log']],'lin')}</div>`,
      b:`<div id="lch-s"></div>`,
      n:'2023–25: 424B4 key business metrics. 2026–30: Bloomberg consensus (BEst), pulled Nov 25 2026; faded bars are estimates. Consensus 2026E of 154 launches implies ~22 in December against 132 flown to Nov 30 (GCAT). Falcon + Starship lines do not add to the consensus total in 2029–30 because different analysts answer each line; the total is drawn as its own line.' })}

    ${sec({ t:'2026–2027 by provider: only what was published', s:'Company or agency numbers with a named source; blank where nobody has published one',
      b:`<div id="lch-p"></div>`,
      n:'No trend estimates of ours. A blank means no company, agency or named source has published a figure we could find. Plans for launch counts are historically optimistic — compare each provider’s 2026 plan with what it actually flew.' })}

    ${sec({ t:'Amazon Leo vs Starlink: deployment per year', s:'Amazon has no rocket of its own — it buys launches, including from SpaceX — so it sits inside other providers’ bars above',
      ctl:`<div class="ctls">${seg('lch-lm','Metric',[['launches','Launches'],['sats','Satellites'],['t','Tonnes']],'launches')}</div>`,
      b:`<div id="lch-l"></div><div class="tw" id="lch-lr" style="margin-top:14px"></div>
        <ul class="pl" style="margin-top:14px">
          <li><strong>FCC milestone:</strong> half the 3,232-satellite Gen1 constellation was due by Jul 30 2026. Amazon asked on Jan 30 2026 for 24 more months; on Jun 5 2026 the FCC <strong>waived</strong> the interim milestone instead, kept <strong>Jul 30 2029</strong> for the full constellation, and took away priority status from satellites launched after Jul 30 2026. Amazon had 396 production satellites up by July (GCAT agrees).</li>
          <li><strong>2026 target:</strong> “more than double” the launch rate to <strong>over 20 missions</strong> (Amazon, Mar 2026). Flown to Nov 30: <strong>9</strong>, one of them lost (Vulcan, Nov 15, ~40 satellites). New Glenn has not flown an Amazon mission.</li>
          <li><strong>Manifest:</strong> “more than 100 missions” (Amazon). Starlink flew 122 dedicated launches in 2025 alone, on rockets SpaceX owns.</li>
        </ul>`,
      n:'GCAT (McDowell), Dec 1 2026: dedicated launches (Starlink = Falcon missions named Starlink; Starship test flights that carried Starlink satellites are left out), catalogued satellites and their mass. 2026: launches to Nov 30; satellites and tonnes Jan–Jun only, the window the catalogue covers. Amazon satellite mass (~490 kg) is McDowell’s estimate. FCC: order of Jun 5 2026 (GeekWire, Fierce Network, CNBC). Amazon targets: aboutamazon.com, Mar 2026. Contracted launches by rocket: Barclays, Jan 9 2026, plus 10 more Falcon 9 in Amazon’s Jan 30 2026 FCC filing. No estimates of ours.' })}
    `,
    init(){
      /* ─ Launches ─ */
      let nMode = 'n';
      const nCfg = () => {
        const series = LCH_GROUPS.map(([k, l, c]) => ({ key:k, label:l, color:c,
          data: Y.map((y, i) => { const v = NV[k][i]; if(nMode === 'n') return v || null; const t = sumAt(NV, i, KEYS); return v ? +(v / t * 100).toFixed(1) : null; }) }));
        return { labels:LBL, series, stacked:true, total: nMode === 'n', unit: nMode === 'n' ? 'launches' : '% of world', transpose:true, seriesHead:'Provider', growthRows: nMode === 'n',
          fmt: nMode === 'n' ? (v => num(v)) : (v => v == null ? '—' : num(v, 0) + '%'),
          tableNote:'2026E: SpaceX = Bloomberg consensus (Starship = the 4 flights already flown); everyone else = flown to Nov 30 × 12/11.' };
      };
      const nBlk = chartBlock($('#lch-n'), { height:'d', ...nCfg(), extra: c => { c.plugins = [fadeEst]; } });
      pills('#lch-nm', v => { nMode = v; nBlk.set(nCfg()); });

      /* ─ Mass ─ */
      let mMode = 't';
      const mGroups = LCH_GROUPS.filter(g => g[0] !== 'SpX-Starship');
      const mCfg = () => {
        const groups = mMode === 't' ? mGroups : mGroups.filter(g => g[0] !== 'Shuttle');
        const series = groups.map(([k, l, c]) => ({ key:k, label: k === 'SpX-Falcon' ? 'SpaceX' : l, color:c,
          data: Y.map((y, i) => { const v = TV[k][i]; if(mMode === 't') return v || null; const t = sumAt(TV, i, NOSHUT); return v ? +(v / t * 100).toFixed(1) : null; }) }));
        return { labels:LBL, series, stacked:true, total: mMode === 't', unit: mMode === 't' ? 'tonnes' : '% of world', transpose:true, seriesHead:'Provider', growthRows: mMode === 't',
          fmt: mMode === 't' ? (v => v == null ? '—' : num(v, v < 10 ? 1 : 0) + ' t') : (v => v == null ? '—' : num(v, 0) + '%'),
          tableNote:'2026E: SpaceX = Bloomberg consensus; everyone else = catalogued Jan–Jun 2026 × 2. SpaceX reported 1,041 t for 1H26 and 1,517 t for 9M26.' };
      };
      const mBlk = chartBlock($('#lch-m'), { height:'d', hidden:['Shuttle'], ...mCfg(), extra: c => { c.plugins = [fadeEst]; } });
      pills('#lch-mm', v => { mMode = v; mBlk.set(mCfg()); });

      /* ─ SpaceX reported + consensus ─ */
      const R = LCH_SPX_REP, CN = LCH_SPX_CONS, SY = [...R.years, ...CN.years];
      const pad = (a, before, after) => [...Array(before).fill(null), ...a, ...Array(after).fill(null)];
      const nR = R.years.length, nC = CN.years.length;
      const S = {   // one row per line, reported then consensus, so YoY runs straight through 2025 → 2026E (faded bars = consensus)
        n:{ unit:'launches', fmt:v => v == null ? '—' : num(v), stacked:true, growthRows:true, series:[
            { key:'f', label:'Falcon',   color:'#2563EB', data:[...R.falcon, ...CN.falcon], stack:'a' },
            { key:'s', label:'Starship', color:'#1B3F94', data:[...R.starship, ...CN.starship], stack:'a' },
            { key:'t', label:'Total (consensus total from 2026E)', color:'#D97706', type:'line', dash:true, skipTotal:true, data:[...R.total, ...CN.total] } ] },
        t:{ unit:'tonnes', fmt:v => v == null ? '—' : num(v) + ' t', stacked:false, growthRows:true, series:[
            { key:'m',  label:'Mass to orbit', color:'#2563EB', data:[...R.massT, ...CN.massT] },
            { key:'mc', label:'of which customer payloads', color:'#1E2733', data:pad(R.custMassT, 0, nC) } ] }
      };
      let sMet = 'n', sLog = false;
      const sCfg = () => ({ labels: SY.map(y => y >= 2026 ? y + 'E' : String(y)), transpose:true, seriesHead:'Series', log:sLog, ...S[sMet] });
      const sBlk = chartBlock($('#lch-s'), { ...sCfg(), extra: c => { c.options.datasets = { bar:{ skipNull:true } }; c.plugins = [fadeEst]; } });
      const rescale = () => { sBlk.set(sCfg()); const y = sBlk.chart.options.scales.y; y.type = sLog ? 'logarithmic' : 'linear'; y.min = undefined; const f0 = S[sMet].fmt; y.ticks.callback = sLog ? (v => { const l = Math.log10(v); return Math.abs(l - Math.round(l)) < 1e-9 ? f0(v) : ''; }) : (v => f0(v)); sBlk.chart.update(); };
      pills('#lch-sm', v => { sMet = v; rescale(); });
      pills('#lch-ss', v => { sLog = v === 'log'; rescale(); });

      /* ─ Published plans ─ */
      const P = (typeof LCH_PUB !== 'undefined') ? LCH_PUB : [];
      const act = (k, y, src) => { const i = iY(y); if(i < 0) return null; return k === 'SpaceX' ? spx(src, i) : (src[k] ? src[k][i] : null); };
      const cell = v => v == null ? '<span style="color:var(--mid)">—</span>' : v;
      $('#lch-p').innerHTML = P.length ? `<div class="tw">${table(['Provider', '2025 flown', '2026 flown (to Nov 30)', '2026 plan', '2027 plan', 'Who said it'],
        P.map(p => [`<b>${p.label}</b>`, cell(num(act(p.k, 2025, LCH.N_ALL))), cell(num(act(p.k, 2026, LCH.N_ALL))), cell(p.p26), cell(p.p27), `<span style="font-size:11.5px">${p.src}</span>`]))}</div>`
        : '<div class="snote" style="margin:0">Being compiled.</div>';

      /* ─ Amazon Leo vs Starlink ─ */
      const LE = LCH_LEO, nz = a => a.map(v => v || null);
      const LM = {
        launches:{ unit:'launches',  fmt:v => v == null ? '—' : num(v),     last:'2026 to Nov 30' },
        sats:    { unit:'satellites',fmt:v => v == null ? '—' : num(v),     last:'2026 Jan–Jun' },
        t:       { unit:'tonnes',    fmt:v => v == null ? '—' : num(v, v < 10 ? 1 : 0) + ' t', last:'2026 Jan–Jun' }
      };
      let lMet = 'launches';
      const lCfg = () => ({ labels: LE.years.map(y => y === 2026 ? LM[lMet].last : String(y)), transpose:true, seriesHead:'Constellation', growthRows:true,
        unit:LM[lMet].unit, fmt:LM[lMet].fmt, series:[
          { key:'star', label:'Starlink (SpaceX)', color:'#2563EB', data:nz(LE.star[lMet]) },
          { key:'amzn', label:'Amazon Leo',        color:'#D97706', data:nz(LE.amzn[lMet]) } ] });
      const lBlk = chartBlock($('#lch-l'), { ...lCfg() });
      const lRe = () => { lBlk.set(lCfg()); lBlk.chart.update(); };
      pills('#lch-lm', v => { lMet = v; lRe(); });
      const RK = LE.rockets, sumK = k => RK.reduce((a, r) => a + r[k], 0), z = v => v ? num(v) : '<span style="color:var(--mid)">—</span>';
      $('#lch-lr').innerHTML = table(['Amazon Leo · rocket', 'Contracted', 'Flown 2023', 'Flown 2025', 'Flown 2026 (to Nov 30)', 'Satellites per launch'],
        [...RK.map(r => [`<b>${r.r}</b>`, num(r.c), z(r.f23), z(r.f25), z(r.f26) + (r.note ? ` <span style="color:var(--mid);font-size:11px">(${r.note})</span>` : ''), r.per]),
         ['<b>Total</b>', '<b>' + num(sumK('c')) + '</b>', '<b>' + sumK('f23') + '</b>', '<b>' + sumK('f25') + '</b>', '<b>' + sumK('f26') + '</b>', '']]);
    }
  });
})();

/* ───── view: conn ───── */
/* Starlink (Connectivity) — the only segment that funds the rest */
registerView({ id:'conn',
  html: `
  <div class="ov-kpis mx-kpis">
    ${tile('Consumer subscribers', num(CONN.subs[1],1) + 'M', '<span class="up">+89%</span> from ' + CONN.subs[0] + 'M a year earlier')}
    ${tile('Consumer ARPU · 9M', '$' + CONN.arpu[1] + '/mo', 'From $' + CONN.arpu[0] + '; back up to $' + CONN.arpuQ3 + ' in Q3')}
    ${tile('Segment adj. EBITDA · 9M', usd(CONN.ebitda[1]), '<span class="up">+60%</span>; op. income ' + usd(IS9M.opinc.conn[1]))}
    ${tile('Satellites in orbit', num(CONN.sats) + '+', CONN.markets + ' markets · ~1,200 consumer subscribers each')}
  </div>

  ${sec({ t:'Growth, nine months against nine months', s:'More subscribers at a lower average price: watch revenue, not one of the two',
    ctl:`<div class="ctls">${seg('conn-m','Metric',[['rev','Revenue'],['subs','Subscribers'],['arpu','ARPU'],['ebitda','Adj. EBITDA']],'rev')}</div>`,
    b:`<div id="conn-c"></div>`,
    n:'Q3 2026 release; satellites from the Q3 2026 10-Q ("over 11,100" broadband and mobile). ARPU fell because the mix moved to cheaper markets (424B4: international expansion and lower-priced plans). Developed markets falling from ~65% to ~40% of subscribers by 2031 is a Deutsche Bank projection (Jul 2026), not company guidance.' })}

  ${sec({ t:'What still caps capacity', s:'V3 satellites need Starship to fly, not to be reusable',
    b:`<ul class="pl">
      <li><strong>V3 does not fit in a Falcon 9.</strong> Flight 14 carried 26 V3 satellites, "about maybe half loaded" (Musk), and added ~10× the downlink of a Falcon 9 Starlink launch (Q3 release); the CFO expects each Starship launch to ramp toward "over 20 times the downlink capacity" of a Falcon 9 launch.</li>
      <li><strong>Users notice it after "a few hundred V3 satellites"</strong>, which Shotwell expects "by mid-next year" (mid-2027).</li>
      <li><strong>2026 capacity and 2027 revenue targets do not depend on Starship</strong> (company, via Needham). A Starship delay hits urban V3 capacity and orbital compute first.</li>
      <li><strong>The 2026 constraint was kit inventory:</strong> V5 kit production ramped in Q3 "alleviating inventory constraints" (CFO). Two of three ex-sales staff interviewed by Paragon think demand saturation comes next: opinion, not evidence.</li>
      <li><strong>Connectivity Q3 gross margin of 55%</strong> includes "a one-time benefit of roughly 3%", mainly tariff refunds; the CFO expects total-company Q4 gross margin "more consistent with the second quarter".</li>
    </ul>`,
    n:'Sources: Q3 2026 release and call transcript (Oct 20 2026); Needham (2026 capacity not dependent on Starship); Paragon/Heron (ex-staff interviews). Note: "60 V3 per launch" is the banks’ figure, not management’s.' })}

  ${sec({ t:'Amazon Leo, side by side', s:'Amazon’s edge is the balance sheet; it still buys launches, including from SpaceX',
    b:`<div class="tw">${table(['', 'Starlink', 'Amazon Leo (ex-Kuiper)'], [
      ['Satellites in orbit', '11,100+', '~330 (UBS); 180 launched in 2025'],
      ['Needed to sell in the US', '—', '578 (Barclays, company)'],
      ['Licensed broadband constellation', '—', '7,700 (12,841 incl. D2D pending)'],
      ['Launch', 'Own rockets; 122 Starlink launches in 2025', 'New Glenn flew 2 of 24 planned in 2026; buys 3 Falcon 9'],
      ['Payback (Wells Fargo model)', '~1 year', '~5 years'],
      ['Satellite broadband share 2030 (Mizuho, Wells Fargo)', '~76%', '~10%'],
      ['Spend', 'Funded by Starlink cash flow + markets', 'Opex > $1B per quarter in 2H26, from AWS cash flow'],
      ['User capacity', '~62M today', '~60M by 2030 (Barclays)']
    ])}</div>`,
    n:'UBS, Barclays (Jan 2026 Amazon note), Wells Fargo and Mizuho. Mizuho and Wells Fargo were IPO banks; their payback model is generous to both (80% margin, 7-year life vs ~64% and ~5 actual).' })}
  `,
  init(){
    const L = ['9M 2025','9M 2026'];
    const M = {
      rev:   { unit:'$M', fmt:v => usd(v), stacked:true, total:true, series:[
               { key:'c', label:'Consumer', color:C.conn, data:CONN.consumerRev, stack:'a' },
               { key:'e', label:'Enterprise & government', color:C.deep, data:CONN.entGovRev, stack:'a' } ],
               note:'Q3 2026 call: "We remain on pace for enterprise and government revenues to exceed consumer connectivity revenues in the future, each" (Shotwell). Enterprise & government revenue grew 91% y/y in Q3.' },
      subs:  { unit:'M', fmt:v => num(v,1) + 'M', series:[ { key:'s', label:'Consumer subscribers (end of period)', color:C.conn, data:CONN.subs } ],
               note:'Shotwell said "just under 14 million" on the call; the release says 13.6M, used here. Excludes enterprise and government accounts.' },
      arpu:  { unit:'$/month', fmt:v => '$' + num(v), series:[ { key:'a', label:'Consumer ARPU', color:C.conn, data:CONN.arpu } ],
               note:'Q3 2026 alone: $69, up 5% sequentially, "benefiting from a favorable customer mix dynamic in the quarter" (CFO).' },
      ebitda:{ unit:'$M', fmt:v => usd(v), series:[ { key:'b', label:'Segment adj. EBITDA', color:C.conn, data:CONN.ebitda } ],
               note:'Adj. EBITDA excludes depreciation of satellites, a real cost here (group D&A $8.9B in 9M).' }
    };
    const mk = k => ({ labels:L, rowHead:'Period', height:'s', ...M[k], tableNote:M[k].note });
    const blk = chartBlock($('#conn-c'), mk('rev'));
    pills('#conn-m', v => blk.set({ stacked:false, total:false, ...mk(v) }));
  }
});

/* ───── view: orb ───── */
/* Orbital compute — physics sound, economics hang on one variable */
registerView({ id:'orb',
  html: `
  <div class="ov-kpis mx-kpis">
    ${tile('Orbital revenue today', '$0', 'All $10.9B of 9M SI revenue is earned on the ground')}
    ${tile('Launch cost needed', '~$100/kg', 'Threshold in the S-1, per Clear Street')}
    ${tile('Deutsche Bank crossover', '$154/kg', 'Full Starship reuse, ~2032')}
    ${tile('One satellite ≈ one rack', '120–150 kW', '110 m² radiator; ~550 km orbit')}
  </div>

  ${sec({ t:'Cost of one gigawatt: in orbit or in a building', s:'The rocket is neither column; its $/kg is an input to the orbital one',
    ctl:`<div class="ctls">${seg('orb-t','Terrestrial $/GW',[['db','DB table'],['ubs','UBS ~40'],['bar','Barclays 50–60'],['hu','Huang ~100']],'db')}</div>`,
    b:`<div id="orb-c"></div>`,
    n:'Orbital column and launch scenarios: Deutsche Bank (Jul 2026); other terrestrial views: UBS, Barclays, and Jensen Huang as cited in DB. Our note: DB’s own terrestrial column ($20–25B/GW) contradicts its footnote (Huang ~$100B/GW); a higher terrestrial cost brings the crossover earlier.' })}

  ${sec({ t:'The dependency chain', s:'The launch moat becomes a compute moat only if compute goes to orbit',
    b:`<div class="chain">
      <div class="lnk weak"><div class="k">Unproven</div><div class="v">Ship reuse at high rate</div><p>Heat shield survives orbital re-entry repeatedly</p></div><div class="arr">→</div>
      <div class="lnk"><div class="k">Follows</div><div class="v">$/kg falls below ~$150</div><p>Each reuse milestone is a step down</p></div><div class="arr">→</div>
      <div class="lnk"><div class="k">Follows</div><div class="v">Orbit beats a building</div><p>Only if satellite cost is ~$900K or less (UBS)</p></div><div class="arr">→</div>
      <div class="lnk"><div class="k">Payoff</div><div class="v">Cost moat in compute</div><p>Today the edge in Memphis is build speed, not cost</p></div>
    </div>
    <div class="ins" style="margin-top:16px"><strong>Read it backwards:</strong> orbital compute is not a side bet on top of renting GPUs. It is the only route by which the launch cost advantage ever becomes a compute cost advantage. That is why Starship timing dominates everything.</div>`,
    n:'The chain is our read. Inputs: Deutsche Bank ($/kg path, Jul 2026) and UBS (satellite break-even ~$900K, between the V2 mini at ~$600K and V3 at ~$1.2M, Jul 2026).' })}

  ${sec({ t:'What is settled and what is not', s:'The physics is not in doubt; engineering at scale is',
    b:`<div class="cols2">
      <div><div class="pt"><i style="background:${C.pos}"></i>Four quantities that can be checked</div><ul class="pl">
        <li><strong>Sunlight:</strong> on a dawn–dusk orbit a panel gets ~40% more energy than on the ground, almost continuously.</li>
        <li><strong>Cooling:</strong> heat radiates to vacuum at a rate physics fixes; the published design dissipates ~1,400 W/m².</li>
        <li><strong>Radiation:</strong> the planned altitude is below the belts that damage electronics.</li>
        <li><strong>Latency:</strong> a few milliseconds round trip at 550 km. Small, not an obstacle.</li></ul></div>
      <div><div class="pt"><i style="background:${C.neg}"></i>Open at scale</div><ul class="pl">
        <li><strong>Heat</strong> is "the single most binding constraint"; radiators weigh ~80% of the satellite (UBS expert).</li>
        <li><strong>Radiation shielding</strong> for commercial accelerators is "unsolved at scale" (Needham).</li>
        <li><strong>No repair:</strong> UBS assumes 5% of GPUs in orbit fail each year.</li>
        <li><strong>Barclays scorecard:</strong> ground wins on upfront cost, life, repair and data speed; orbit only on running cost and scale.</li></ul></div>
    </div>`,
    n:'UBS and Needham initiations, Barclays. With a 5-year life matched to NVIDIA chips, Starcloud’s $0.002/kWh becomes $0.048/kWh (Barclays).' })}

  ${sec({ t:'The obstacle that may bind before cost', s:'Open question 2 — no filing or analyst note addresses it',
    b:`<p class="lede" style="font-size:13px">Data-protection regimes are written in terms of territory. A US-registered satellite processing a European bank’s records while over a third country fits none of their categories. If regulated customers cannot legally use orbital compute, the market shrinks to workloads with <strong>no residency obligations</strong> — a fraction of what the case assumes.</p>`,
    n:'Our own work, not yet done: GDPR transfer rules, national data-localisation laws, and how the Outer Space Treaty’s state-of-registry jurisdiction interacts with them.' })}
  `,
  init(){
    const T = { db:null, ubs:TERR.ubs, bar:TERR.barclays, hu:TERR.huang };
    const mk = k => ({ labels:ORB.map(r => r.k + ' · $' + num(r.kg) + '/kg'), unit:'$B per GW', fmt:v => '$' + num(v) + 'B', rowHead:'Launch scenario',
      series:[ { key:'o', label:'In orbit', color:C.conn, data:ORB.map(r => r.orbital) },
               { key:'t', label:'In a building' + (k === 'db' ? ' (DB)' : ''), color:C.si, data:ORB.map(r => T[k] == null ? r.terr : T[k]) } ],
      tableNote:'Orbit ÷ building: ' + ORB.map(r => r.k + ' ' + (r.orbital / (T[k] == null ? r.terr : T[k])).toFixed(1) + '×').join(' · ') +
        '. Other frames: UBS 1 GW with 140 Starship launches at $250/kg — $40.4B orbit vs $46.2B ground; Google Suncatcher ~$810/kW/yr in orbit below $200/kg vs $570–3,000 on the ground.' });
    const blk = chartBlock($('#orb-c'), mk('db'));
    pills('#orb-t', v => blk.set(mk(v)));
  }
});

/* ───── view: def ───── */
/* Defense — the revenue that keeps growing, and the rules of the road */
registerView({ id:'def',
  html: `
  <div class="ov-kpis mx-kpis">
    ${tile('Defense obligations · FY26 to date', usd(DEF.oblig9M26), 'First 3 quarters of US fiscal 2026 vs ' + usd(DEF.obligFY25) + ' in all of FY25 (Bloomberg Government)')}
    ${tile('Federal share of 2025 revenue', '~20%', 'Needham')}
    ${tile('Government share, Q4 2026', '< 10%', 'Musk on X, Nov 6 (press); < 5% a year from now')}
    ${tile('Golden Dome, total', '> $175B', 'UBS; $25B initial funding')}
  </div>

  ${sec({ t:'The contracts', s:'Headline values are ceilings and programme totals, not committed revenue',
    b:`<div id="def-c"></div>`,
    n:'Sources: Bloomberg Government (Nov 2026; AMTI and Space Data Network Backbone values from Space Command); Space Force NSSL Phase 3 award (press); other values from press reports of the awards. Q3 2026 release: 18 NSSL, 3 crewed ISS and 3 Starfall missions added to the pipeline. UBS counts > $20B of US government contracts.' })}

  ${sec({ t:'A falling government share is a trade, not a win', s:'The mix swaps political exposure for exposure to the AI capital cycle',
    b:`<div class="cols2">
      <ul class="pl">
        <li><strong>Government work</strong> is sticky, good-margin and proven in conflict (Ukraine changed the DoD’s stance). It also concentrates revenue in a buyer that sets terms.</li>
        <li><strong>What replaces it</strong> is rented compute: 40% of revenue, cancellable on 90 days, from a handful of AI developers — more correlated with the rest of a portfolio.</li></ul>
      <ul class="pl">
        <li><strong>Golden Dome sets the architectural precedent.</strong> Once a defence constellation is designed around SpaceX hardware and protocols, switching costs for the DoD are very large, and allies tend to follow the standard.</li>
        <li><strong>Dual use is the same fact as risk #7:</strong> defence growth and exposure to jamming, spoofing and escalation cannot be judged separately.</li></ul>
    </div>`,
    n:'Our read. Government-share figures: Musk on X, Nov 6 2026 (MT Newswires).' })}

  ${sec({ t:'Owning the ship, not the sea', s:'The company owns its satellites but cannot own the orbits they occupy',
    b:`<div class="cols3">
      <div class="biz" style="--c:${C.pos}"><div class="k">Owned outright</div><p>Satellites, ground stations, rockets, patents. Ordinary property.</p></div>
      <div class="biz" style="--c:#B45309"><div class="k">Licensed, not owned</div><p>Spectrum and orbital positions. Granted nationally, with deployment deadlines. <strong>Revocable — use it or lose it.</strong></p></div>
      <div class="biz" style="--c:${C.neg}"><div class="k">Nobody can own</div><p>Orbital shells, the Moon, any volume of space. No legal mechanism transfers title.</p></div>
    </div>
    <details class="tbl"><summary>Outer Space Treaty (1967) — what binds SpaceX</summary><div class="tw">${table(['Provision','Effect','Consequence'],[
      ['No national appropriation','Space cannot be claimed by sovereignty, use or occupation','No title over an orbit for any company or state'],
      ['State responsibility for private operators','Each state authorises and supervises its companies','The US answers for SpaceX in orbit — the basis of its licensing lever'],
      ['Launching-state liability','Damage liability falls on the launching state','Collision and debris liability reaches the government'],
      ['State-of-registry jurisdiction','Objects stay under the registering state','Private property under US jurisdiction wherever it flies'],
      ['Weapons restriction','WMD banned in orbit; conventional military activity is not','Nothing bans a conventional attack on a satellite']
    ])}</div><div class="snote" style="margin:0;border:none;border-top:1px solid var(--bdr);border-radius:0">Ratified by well over a hundred states including every significant launcher; core provisions are widely treated as general international law.</div></details>`,
    n:'Outer Space Treaty (1967). Our read: the position is secured by occupation, de facto not de jure — the natural-monopoly pattern that historically ends in regulated access (risk #3). Market-by-market approvals are an operating cost; a withdrawal by the home regulator would be existential.' })}
  `,
  init(){
    chartBlock($('#def-c'), { labels:DEF_CONTRACTS.map(r => r[0]), horizontal:true, unit:'$M', fmt:v => usd(v,1), rowHead:'Contract',
      series:[ { key:'v', label:'Headline value', color:C.steel, data:DEF_CONTRACTS.map(r => r[1]) } ],
      tableNote: DEF_CONTRACTS.map(r => '<b>' + r[0] + '</b>: ' + r[2]).join(' · ') });
  }
});

/* ───── view: comp ───── */
/* Why this operator — simultaneity, alternatives, supply chain */
registerView({ id:'comp',
  html: `
  ${sec({ t:'Four capabilities at once', s:'The case is simultaneity, not superiority on any single axis',
    b:`<div class="tw">${table(['', 'Reusable heavy launch', 'Satellites in volume', 'An operating network', 'Capital at scale'], [
      ['<b>SpaceX</b>', '<span class="tag ok">Owns</span>', '<span class="tag ok">Owns</span>', '<span class="tag ok">Owns</span>', '<span class="tag wait">Rented from markets</span>'],
      ['<b>Large tech rival</b> (Amazon Leo)', '<span class="tag open">Buys it</span>', '<span class="tag wait">Building</span>', '<span class="tag wait">Building</span>', '<span class="tag ok">Unlimited</span>'],
      ['<b>Small commercial launchers</b>', '<span class="tag wait">Small payload</span>', '<span class="tag open">No</span>', '<span class="tag open">No</span>', '<span class="tag open">No</span>'],
      ['<b>State programmes</b>', '<span class="tag wait">Growing</span>', '<span class="tag wait">Some</span>', '<span class="tag open">No retail network</span>', '<span class="tag wait">Public, not investable</span>'],
      ['<b>Legacy heavy-lift contractors</b>', '<span class="tag wait">Expendable</span>', '<span class="tag open">No</span>', '<span class="tag open">No</span>', '<span class="tag n">—</span>']
    ])}</div>`,
    n:'Our read, from the 424B4 (Business, competition), the Amazon Leo comparison in the Starlink tab and the sell-side initiations. State programmes are better read as a reason to discount the incumbent’s long-run pricing power than as alternatives to buy.' })}

  ${sec({ t:'How to test an alternative', s:'Each test uses published data',
    b:`<div>
      <div class="gl"><b>Small launchers</b><span>Payload to orbit per flight, and the demonstrated re-flight interval of the same vehicle. A few hundred kilos is a different industry from a hundred tonnes.</span></div>
      <div class="gl"><b>State programmes</b><span>Whether the programme sells connectivity to paying civilian customers outside its own territory — the step that turns capacity into a competing business.</span></div>
      <div class="gl"><b>Legacy contractors</b><span>Cost per kilogram and cadence. Relevant for second-source government work, not on the cost curve this thesis depends on.</span></div>
    </div>`,
    n:'Our framework; each test uses published company data (payload, cadence, cost per kilogram, paying customers).' })}

  ${sec({ t:'Supply chain, honestly', s:'There is no undiscovered supplier: the market has scanned the list since the June IPO',
    b:`<div class="tw">${table(['Company', 'Link to SpaceX', 'What it tells you'], [
      ['<b>Filtronic</b> (FTC:AIM)', 'E-band SSPA modules for ground stations; 5-year deal (Apr 2024), $19.7M first order. SpaceX gets warrants on up to 10% of the equity.', 'SpaceX was paid in equity to be a customer. Tranche vesting is a public gauge of the ground-station build. The market has already priced the link.'],
      ['<b>Credo</b> (CRDO)', '$537M relationship, ~28% of Credo revenue: active copper cables and optical DSPs for Colossus.', 'Direct Colossus driver, but SpaceX is one customer of a much larger business — no longer a pure play.'],
      ['<b>Tesla</b> (TSLA)', '$650M of products/services to SpaceX (6.88% of SpaceX cost of goods, Bloomberg SPLC); Terafab partner (Q3 2026 call).', 'The only other listed way into the ecosystem; independent committees are evaluating a combination, no terms agreed (Q3 2026 call).'],
      ['<b>Howmet</b> (HWM)', 'Structural components.', 'SpaceX is one piece of a diversified mix.']
    ])}</div>`,
    n:'Filtronic: company announcement (RNS) of the SpaceX strategic agreement, Apr 2024, as summarised by Cavendish (non-independent research, Filtronic’s broker). Credo, Tesla, Howmet: Bloomberg SPLC (Nov 12 2026), relationship data compiled from company disclosures. Terafab and the Tesla committees: SpaceX Q3 2026 call. No share prices are shown.' })}
  `
});

/* ───── view: risk ───── */
/* What can go wrong — ranked by how much each would change the conclusion */
const RISKS = [
  { t:'The rocket programme runs late', k:'timing',
    w:'Everything beyond today’s Starlink — V3 urban capacity, orbital compute, the launch-to-compute moat — sits behind one unsolved problem: surviving orbital re-entry repeatedly without rebuilding the heat shield. Delay postpones the case rather than destroying it, but postponing while spending $48B of capex in nine months changes its value.',
    seen:'Launches 113 vs 128 (−12%), mass to orbit −7%, Space EBITDA from +$803M to −$199M as R&D rose. Q3: 35 launches vs 46 expected by Clear Street.',
    watch:'FAA licences and investigations, flights and mass per quarter, and above all whether one vehicle re-flies in quick succession.',
    mit:'2026 Starlink capacity and 2027 revenue targets do not depend on Starship (management, as reported by Needham).' },
  { t:'Licences turn out to be political instruments', k:'answer?',
    w:'Orbital slots and spectrum are licensed, not owned: granted nationally, with deployment deadlines, and revocable. The founder is unusually exposed politically. A government that is also the largest single customer has two levers, not one.',
    watch:'Any proceeding to review existing authorisations, changes to deployment milestones, competitive re-bidding of work now awarded directly.' },
  { t:'The network is forced open to competitors', k:'changes the answer',
    w:'Telecoms that built dominant fixed networks were made to lease capacity to rivals at regulated prices. The same logic applies with unusual force: orbital shells and spectrum are finite public resources. Starlink would go from retail ISP with subscription margins to infrastructure landlord with regulated rents — a different business.',
    watch:'Competition probes framed around access to orbital capacity, any national regulator conditioning market access on wholesale terms, competitor lobbying.',
    mit:'Clear Street: Ku/Ka spectrum is "comparatively abundant", the barrier is economic. Against: governments distrust "a U.S.-controlled satellite monopoly", and the move into mobile and suburban retail widens the regulatory surface. Clear Street’s bear case (10×) halves its ~$94/share Connectivity value — the closest reference anyone gives. Open question 3.' },
  { t:'The AI spending cycle turns', k:'timing',
    w:'Rented compute was 40% of nine-month revenue and almost all the growth, on contracts either side can end on 90 days. Same chips at the same prices, same small group of buyers, same oversupply if it comes.',
    seen:'One SI customer (Customer B) was 34.5% of group revenue in 3Q26, up from 19.5% in 2Q26 (10-Qs). 2027 non-cancellable commitments are $25.6B, though ~$19.6B of that is the EchoStar spectrum purchase, not compute (Q3 10-Q, 424B4).',
    watch:'Renewal terms, the price per MW on new deals, any large client announcing its own facilities.',
    mit:'The fallback is reallocating capacity to Grok: the goal is to split compute "50/50, more or less" between internal use and rentals (Musk, Q3 call). Today pricing is rising: contracts are "renewing at higher dollars per watt, not lower" (Musk).' },
  { t:'Promised timelines are not met', k:'timing',
    w:'The case needs a reusable rocket, a satellite generation, a compute build-out and a chip fab to all work, on time, under one person’s attention. Announced programmes are not commitments. There is no succession plan in the filings.',
    watch:'Starship weekly in 1H27, twice weekly in 2H27; 13 GW by end-2027; Starlink Mobile US service in early 2028; Terafab volume around 3Q28 (all Q3 2026 call); ~$500B exit ARR in Dec 2027, Musk’s "best guess" (Baron conference, Nov 6), vs a $33–37B 1Q27 revenue guide.' },
  { t:'The rival with an unlimited balance sheet closes the gap', k:'timing',
    w:'Amazon is behind and missed its own targets, but it can fund Leo indefinitely from AWS without returning to capital markets — exactly what SpaceX cannot do.',
    watch:'Leo satellites in orbit vs the 578 needed to sell in the US; New Glenn cadence; Leo opex (> $1B a quarter in 2H26).' },
  { t:'Dual-use status invites consequences', k:'timing',
    w:'The network serves defence customers and a military constellation shares its hardware, which blurs the civil–commercial line. The practical threat is electronic — jamming, spoofing, cyber — not satellites destroyed. Defence revenue growth and this exposure are the same fact.',
    watch:'Wording and attribution of the 2022 Russian UN statement still to be verified before relying on it.' },
  { t:'Minority shareholders have little recourse', k:'governance',
    w:'Dual-class shares give the founder ~82% of the vote. Controlled-company exemptions apply; capital allocation (a $60B acquisition, affiliate deals) needs no minority approval. $12.9B of $38.8B debt is related-party.',
    seen:'Independent committees at SpaceX and Tesla are evaluating a combination, no terms agreed; Tesla needs 50% of all shares. Q3 other income included $561M from a related party.',
    watch:'Musk’s ~6.4B Class A shares unlock Jun 12 2027; S&P 500 entry expected around Aug 2027 (UBS).' },
  { t:'An orbital debris cascade is uninsurable', k:'tail',
    w:'Under the treaty, liability falls on the launching state. Commercial insurance for constellation-scale collision risk is thin and a cascade has no financial backstop. The loss would be the operating environment, not individual assets.',
    seen:'Starlink has de-orbited 1,446 satellites (Barclays) — end-of-life discipline exists.',
    watch:'Open question 7 — no source covers insurance. Our own work.' }
];

registerView({ id:'risk',
  html: `
  <div class="ins a"><strong>What the bad cases share:</strong> most postpone the case rather than refute it. Two are exceptions that change the answer, not just the timing —
  <strong>forced network sharing</strong> (#3) and <strong>data-residency rules blocking orbital compute</strong> (Orbital compute tab). Neither is modelled by any bank.</div>
  ${sec({ t:'Ranked by how much each would change the conclusion', s:'None requires a disaster; most are ordinary commercial outcomes',
    b:`<div class="rk"><div class="rk-l" id="risk-l"></div><div class="rk-d" id="risk-d"></div></div>`,
    n:'Our ranking. Facts in each card: Q3 2026 release and 10-Q, 424B4, Q2 and Q3 2026 calls, and the sell-side notes named.' })}
  `,
  init(){
    const tagOf = k => k === 'changes the answer' ? '<span class="tag open">Changes the answer</span>' : k === 'governance' ? '<span class="tag n">Governance</span>' : k === 'tail' ? '<span class="tag n">Tail</span>' : k === 'answer?' ? '<span class="tag wait">Could change it</span>' : '<span class="tag n">Timing</span>';
    $('#risk-l').innerHTML = RISKS.map((r,i) => `<button class="rk-b" data-i="${i}"><span class="n">${i+1}</span><span>${r.t}</span></button>`).join('');
    const pick = i => { const r = RISKS[i];
      $$('#risk-l .rk-b').forEach(b => b.classList.toggle('active', +b.dataset.i === i));
      $('#risk-d').innerHTML = `<h4>${i+1} · ${r.t}</h4><div style="margin-bottom:10px">${tagOf(r.k)}</div><p class="lede">${r.w}</p>` +
        (r.seen ? `<div class="blk"><div class="k">Already visible</div><p>${r.seen}</p></div>` : '') +
        (r.mit ? `<div class="blk"><div class="k">What the sources add</div><p>${r.mit}</p></div>` : '') +
        `<div class="blk"><div class="k">What to watch</div><p>${r.watch}</p></div>`; };
    $$('#risk-l .rk-b').forEach(b => b.onclick = () => pick(+b.dataset.i)); pick(0);
  }
});

/* ───── view: tgt ───── */
/* Stated targets — what Musk and SpaceX management have promised in public, and what has happened since.
   Catalogue started from SOURCES/ELON_MEDIA_GUIDE.md; quotes re-checked against the SpaceX Q2/Q3 2026 call transcripts where they exist. Every row was re-checked on Nov 25 2026 against the source named
   in "Evidence" unless it says "not re-checked". Status as of Nov 25 2026. */
const TGT_EV = {
  call:  'Company call transcript',
  off:   'Official transcript',
  third: 'Third-party transcript',
  press: 'Press report only',
  nrc:   'Not re-checked'
};
const TGT = [
  // topic, target, stated (date · venue), evidence key, status key, status note
  ['rev',  '$100B of ARR by the end of 2026, "annualized revenue based on the month of December"', 'Oct 20 2026 · Q3 call (CFO); also Q2 call and Baron conference', 'call', 'open', 'Q4 2026 print settles it. Q3 was $14.6B (~$58B annualised); Musk expects ~70% q/q growth in Q4.'],
  ['rev',  '~$500B annualised revenue in December 2027 — "my best guess"', 'Nov 6 2026 · Baron conference', 'third', 'open', 'Consensus 2027 revenue $187B; J.P. Morgan ~$400B exit ARR.'],
  ['rev',  '$1T annualised revenue by end-2027 — about 2% likely, in his words', 'Nov 6 2026 · Baron conference', 'third', 'open', 'Stated as a low-probability case, not a target.'],
  ['rev',  '10 GW online by end-2027 → $300–500B a year of revenue (≈ $30–50 per watt)', 'Aug 11 2026 · SpaceX all-hands', 'press', 'open', '1.4 GW was running at the time.'],
  ['gw',   'Compute: a little over 2 GW at end-2026 and 5–10 GW by 2027 (CFO)', 'Sep 10 2026 · Goldman Sachs conference', 'press', 'raised', 'Raised on Oct 20 to 2.5–3 GW at YE26 and +10 GW during 2027.'],
  ['gw',   'Adding ~0.5 GW a month now; more than 1 GW a month by end-2027', 'Nov 18 2026 · TomorrowX Summit', 'press', 'open', 'Implies ~3 GW at YE26 if the pace holds.'],
  ['gw',   'Build cost ~60% of industry estimates ("off by a factor of two")', 'Nov 18 2026 · TomorrowX Summit', 'press', 'open', 'J.P. Morgan models ~$33B per GW and reports SpaceX sees its cost in the mid-$30sB range, "potentially well below the costs of others" (Oct 21 2026).'],
  ['ship', 'Catch the ship on the next flight, "end of this month" (August)', 'Aug 4 2026 · Q2 call', 'call', 'slipped', 'Caught on Flight 15, Nov 14 — about three months later; the booster was lost on that flight (J.P. Morgan; press, not yet a company disclosure).'],
  ['ship', 'At least one Starship flight a day, "probably a year from now"', 'Aug 4 2026 · Q2 call', 'call', 'walked', 'Oct 20: weekly in 1H27, twice weekly or more in 2H27.'],
  ['ship', 'Weekly flights "at some point in the first half of next year", twice weekly or more in 2H27', 'Oct 20 2026 · Q3 call', 'call', 'open', 'Flight 13 → 14 gap was ~9 weeks. Re-flying the caught ship by early 2027 is management’s aim per J.P. Morgan (Nov 2026), not stated on the call.'],
  ['ship', 'Full reusability is the 2026 breakthrough', 'Jan 22 2026 · Davos', 'nrc', 'partly', 'Ship caught (Nov 14) but booster lost and no stage re-flown (J.P. Morgan; press); reflight now targeted for early 2027.'],
  ['ship', 'Under $100 per kg to orbit', 'Nov 6 2026 · Baron conference', 'third', 'open', 'No date attached. Clear Street reads the S-1 as requiring ~$100/kg for orbital compute.'],
  ['ship', '~1 million tons to orbit in three or four years', 'Feb 5 2026 · Dwarkesh Podcast', 'off', 'open', '2025: ~2,200 tons in total (Bloomberg).'],
  ['ship', 'Uncrewed Starships to Mars in the late-2026 window', 'May 2025 · Starbase update', 'nrc', 'walked', 'Dropped in Feb 2026 for a Moon-first plan; Mars work resumes in 5–7 years.'],
  ['orb',  'Space becomes the cheapest place to put AI within 36 months, "maybe 30"', 'Feb 5 2026 · Dwarkesh Podcast', 'off', 'open', 'Implies ~2028–29. Bank models put cost parity in the 2030s.'],
  ['orb',  'Full AI-1 compute satellites launch late 2027', 'Jun 12 2026 · Shotwell on CNBC', 'off', 'open', 'Dates have held since June.'],
  ['orb',  'Starmind compute satellites: first launch Q3 2027, large volume 2028, very large 2029 ("I\'m just guessing")', 'Nov 6 2026 · Baron conference', 'third', 'open', 'Q3 call: Starmind satellites begin flying in 2027.'],
  ['orb',  'Terafab first test chip functional "in approximately May or June of next year"', 'Oct 20 2026 · Q3 call (repeated Nov 18 at TomorrowX)', 'call', 'open', 'Volume production "around Q3 of 2028" at Gibbons Creek (Q3 call). No cost or construction schedule given at the March launch event.'],
  ['conn', 'Starlink Mobile U.S. service in early 2028, after Mobile V2 satellites fly in 2027', 'Oct 20 2026 · Q3 call', 'call', 'open', 'J.P. Morgan expects 2029.'],
  ['conn', 'Direct-to-cell V2 in 2027; 800 MHz micro-cells in production in 2027', 'Nov 18 2026 · NYT DealBook', 'nrc', 'open', ''],
  ['conn', 'Starlink V3 → ~100× today\'s bandwidth in two to three years', 'Nov 6 2026 · Baron conference', 'nrc', 'open', 'First V3s flew on Starship (26 per flight vs 60 planned).'],
  ['other','Long-run margins ~70% gross, ~45% net', 'Jun 4 2026 · IPO roadshow', 'nrc', 'open', '2025: 49% gross, −26% net.'],
  ['other','AI will be ~99% of SpaceX\'s value in four or five years', 'Aug 11 2026 · SpaceX all-hands', 'press', 'open', 'Not testable near term.'],
  ['other','Capex lower than peers ("not quite as much")', 'Jun 12 2026 · Shotwell on CNBC', 'off', 'open', 'Capex was $48B in 9M 2026; ~$300B implied for 2027.']
];
const TGT_ST = { open:['Open','n'], raised:['Raised','ok'], slipped:['Slipped','wait'], walked:['Walked back','open'], partly:['Partly met','wait'] };
const TGT_TOPIC = [['all','All'],['rev','Revenue'],['gw','Compute build'],['ship','Starship'],['orb','Orbital & chips'],['conn','Starlink'],['other','Other']];

registerView({ id:'tgt',
  html: `
  <div class="ov-kpis mx-kpis" id="tgt-tiles"></div>

  ${sec({ t:'What was promised, and what happened', s:'Public targets from Musk, Shotwell and the CFO, each checked against the source named',
    ctl:`<div class="ctls">${seg('tgt-f','Topic',TGT_TOPIC,'all')}</div>`,
    b:`<div class="tw" id="tgt-t"></div>`,
    n:'Evidence: <b>company call</b> = SpaceX earnings-call transcript; <b>official transcript</b> = published by the host (Dwarkesh, CNBC); <b>third-party transcript</b> = TeslaNorth\'s transcript of the Baron talk, not checked word for word by its publisher; <b>press report only</b> = no transcript or recording was checked; the quote rests on a news write-up of the talk (Teslarati, Dealroom, BGR) — treat as unconfirmed; <b>not re-checked</b> = not yet compared with a transcript. Where a Q2 or Q3 2026 call transcript carries the same target, the call is cited instead. Status as of Nov 25 2026.' })}

  ${sec({ t:'How to read Musk\'s timelines', s:'Our read: his own rule, and the 2026 record',
    b:`<ul class="pl">
      <li><strong>He sets deadlines at about 50% odds</strong> and expects to be late half the time (Dwarkesh, Feb 2026). Treat a date as a median, not a commitment.</li>
      <li><strong>Hardware slips one to two quarters:</strong> the ship catch came ~3 months after the Q2-call promise; full reuse and orbital refuelling moved from 2026 to early 2027.</li>
      <li><strong>Cadence promises get walked back within a quarter:</strong> "at least one flight a day", "probably a year from now" (Q2 call, Aug) became weekly → twice weekly in 2027 (Oct).</li>
      <li><strong>Compute guidance has been raised, not cut</strong> (CFO 5–10 GW in Sep, press → "highly confident of 10 gigawatts incremental next year" on the Oct call), and the build rate he cites (0.5 GW a month, press) supports it. Compute is the part the market pays for.</li>
      <li><strong>Revenue targets come with his own odds:</strong> ~$500B exit ARR in 2027 is a "best guess"; $1T about 2%. The Bull scenario uses the first, never the second.</li>
    </ul>`,
    n:'Dwarkesh Podcast official transcript (Feb 5 2026); SpaceX Q2 and Q3 2026 call transcripts; Baron conference transcript (TeslaNorth, Nov 7 2026).' })}

  ${sec({ t:'Where to hear it', s:'The five sources worth the time, in order',
    b:`<ul class="pl">
      <li><strong>Baron Investment Conference, Nov 6 2026</strong> — ARR path and his own odds; Starmind dates. Third-party transcript: <a href="https://teslanorth.com/2026/11/07/elon-musks-full-ron-baron-interview-2026-tesla-spacex-starship-ai-and-more/" target="_blank" rel="noopener">TeslaNorth</a>.</li>
      <li><strong>TomorrowX Summit with Gavin Baker, Nov 18 2026</strong> — build rate, cost per GW, Terafab. <a href="https://www.youtube.com/watch?v=DY8clym2-jQ" target="_blank" rel="noopener">YouTube</a>.</li>
      <li><strong>Dwarkesh Podcast, Feb 5 2026</strong> — the orbital-compute case and his deadline rule. <a href="https://www.dwarkesh.com/p/elon-musk" target="_blank" rel="noopener">Official transcript</a>.</li>
      <li><strong>Shotwell on CNBC, Jun 12 2026</strong> — AI-1 satellites, capex discipline. <a href="https://pressroom.versantmedia.com/cnbc/press-releases/cnbc-exclusive-transcript-spacex-president-and-coo-gwynne-shotwell-speaks-cnbcs" target="_blank" rel="noopener">Official transcript</a>.</li>
      <li><strong>SpaceX all-hands, Aug 11 2026</strong> — 10 GW → $300–500B; AI as ~99% of value. <a href="https://www.teslarati.com/spacexs-next-trillion-dollar-bet-has-nothing-to-do-with-rockets-musk-tells-staff/" target="_blank" rel="noopener">Teslarati report (press)</a>.</li>
    </ul>`,
    n:'Primary sources first: SpaceX Q2 (Aug 4 2026) and Q3 (Oct 20 2026) earnings-call transcripts (ir.spacex.com), the Dwarkesh and CNBC official transcripts above. The all-hands and TomorrowX items rest on press reports and video, not a published transcript.' })}
  `,
  init(){
    let f = 'all';
    const draw = () => {
      const rows = TGT.filter(r => f === 'all' || r[0] === f);
      $('#tgt-t').innerHTML = table(['Target','Stated','Evidence','Status','Since then'],
        rows.map(r => [`<span style="white-space:normal;display:inline-block;max-width:340px;text-align:left">${r[1]}</span>`, r[2], `<span class="tag ${r[3]==='nrc'?'n':r[3]==='press'?'wait':'e'}">${TGT_EV[r[3]]}</span>`,
          `<span class="tag ${TGT_ST[r[4]][1]}">${TGT_ST[r[4]][0]}</span>`, `<span style="white-space:normal;display:inline-block;max-width:300px;text-align:left">${r[5]}</span>`]));
    };
    pills('#tgt-f', v => { f = v; draw(); });
    const n = k => TGT.filter(r => r[4] === k).length;
    $('#tgt-tiles').innerHTML = tile('Targets tracked', TGT.length, 'Musk, Shotwell, CFO · Jan–Nov 2026') +
      tile('Still open', n('open'), 'Most fall due in 2027') +
      tile('Slipped or walked back', n('slipped') + n('walked') + n('partly'), 'All on Starship and Mars') +
      tile('Raised', n('raised'), 'Compute build guidance');
    draw();
  }
});

/* ───── view: src ───── */
/* Sources & open questions — who said what, what it implies, what is still open */
const QUESTIONS = [
  ['1 · Colossus renewals', 'wait', 'Advanced', 'Renewals price higher (Musk) and pricing runs "slightly above the high end" of $30–50/W (CFO, Q3 call); backlog $63B. Exit is open to either party and SpaceX can absorb capacity. The question is the price when supply catches up.'],
  ['2 · Law for data processed in orbit', 'open', 'Our work', 'No source touches it. Could bind before physics or cost.'],
  ['3 · Forced network sharing, quantified', 'open', 'Our work', 'Pieces exist (Clear Street Connectivity margins high-70s to mid-80s, its 10× bear case halves Connectivity value). Nobody models a regulated-utility case.'],
  ['4 · Compute obsolete before orbit', 'wait', 'Bounded', 'The risk is GPUs, not buildings. Clearest exposure: Colossus I (~100k H100) backing Anthropic to 2029. No bank models obsolescence.'],
  ['5 · Terafab EUV from ASML', 'wait', 'Unanswered', 'Asked directly on the Q3 call; Musk gave the schedule and thanked ASML but did not confirm an order. Look for the answer on ASML’s side.'],
  ['6 · Mobile: what it costs to enter as a carrier', 'wait', 'Reframed', '~79 MHz with EchoStar and 800 MHz deals; US carriers refused wholesale access; UBS assumes ~$200B of Connectivity capex to 2031.'],
  ['7 · Who insures a mega-constellation', 'open', 'Our work', 'No source covers it. Only data point: 1,446 satellites de-orbited.'],
  ['8 · Did Google get its capacity by Sep 30', 'wait', 'Ask IR', 'Not in the Q3 release or call. Termination / price-cut right after a month’s grace.'],
  ['9 · A Tesla combination for SPCX minorities', 'wait', 'Watching', 'Independent committees, no terms. Tesla needs 50% of all shares; Musk holds ~82% of the SpaceX vote.']
];
const GLOSSARY = [
  ['Falcon 9 / Starship','Rockets. Falcon 9 flies weekly and lands its booster (up to 34 flights); Starship carries ~100 t and is in testing.'],
  ['Starlink · V2 mini / V3','The satellite internet service and its satellite generations. V3 only fits in Starship.'],
  ['Colossus','The Memphis data centres. Buildings with chips, not in space.'],
  ['Nameplate compute','Installed power of those data centres, in gigawatts: 1.7 GW at Sep 30 2026.'],
  ['Starshield','The military version of the network: same hardware, government-grade encryption.'],
  ['IDIQ','Government contract that pre-approves a supplier up to a ceiling without committing to buy.'],
  ['Cost parity','Where orbital and terrestrial compute cost the same. Not zero cost.'],
  ['Adj. EBITDA','Excludes depreciation of satellites and chips — a real cost here ($8.9B in 9M).'],
  ['Data residency','Rules on where data may be processed. Satellites have no fixed place.'],
  ['Wholesale access','A duty to lease network capacity to rivals at regulated prices.'],
  ['De facto / de jure','In practice / in law. SpaceX’s orbital position is the first, never the second.']
];

registerView({ id:'src',
  html: `
  ${sec({ t:'Who said what', s:'Every bank that initiated helped sell the listing. Read them for mechanics, not for the price',
    b:`<div id="src-c"></div>`,
    n:'Not cited as targets. Cestrian (Accumulate, no PT, "valuation meaningless" at 61× EV/sales) and Paragon/Heron (3 ex-sales staff) carry no target. Barclays’ note is on Amazon, not SpaceX.' })}

  ${sec({ t:'What those targets require', s:'Own arithmetic on the banks’ own numbers',
    b:`<ul class="pl">
      <li><strong>Wells Fargo:</strong> 30× $7.1 on ~13.2B shares implies <strong>~$93B of 2028 net income</strong>, against −$413M in 9M26.</li>
      <li><strong>UBS</strong> is already behind reality: it modelled $49.9B capex and −$10.9B FCF for all of 2026; nine months show $48.1B and −$35.0B.</li>
      <li><strong>Clear Street</strong> calls its model conservative and still sits 54% above FY27 revenue consensus.</li>
      <li><strong>No bank</strong> models compute obsolescence, forced network sharing or data residency.</li>
    </ul>`,
    n:'Our arithmetic on the banks’ published numbers and the Q3 2026 release. Inconsistencies we found across the notes: UBS shows net cash three ways, Needham names Meta for Google, aircraft counts range from 1,400 to ~12,000.' })}

  ${sec({ t:'Open questions', s:'Status after the Nov 17 2026 source review and Q3 call',
    ctl:`<div class="ctls">${seg('src-f','Show',[['all','All'],['open','Our own work'],['wait','In progress']],'all')}</div>`,
    b:`<div id="src-q"></div>`,
    n:'Questions 2 and 3 are the two outcomes that would change the answer rather than the timing.' })}

  ${sec({ t:'Reference', s:'Corrections made in the review and a plain-English glossary',
    b:`<details class="tbl"><summary>Corrected on Nov 17 2026 (9)</summary><div class="tw" style="padding:4px 13px"><ul class="pl">
        <li>90-day cancellation is open to <strong>either party</strong>, after a ramp period (10-Q).</li>
        <li>Falcon 9 at $2,700/kg is the <strong>2010</strong> cost.</li>
        <li>Ground stations: ~400, not ~150.</li>
        <li>"Blasting ahead of LEO" was Barclays on <strong>Amazon Leo</strong>, in an Amazon note.</li>
        <li>The ship was <strong>caught on Flight 15 (Nov 14 2026)</strong> (J.P. Morgan; press, not yet a company disclosure); re-flying the same ship (target early 2027) is the next test.</li>
        <li>Runway is <strong>~5 quarters</strong>, not ~two years.</li>
        <li>"Not about feasibility": engineering at scale (heat, radiation) is still open.</li>
        <li>SpaceX does not pay spot for third-party capacity: it <strong>rents its compute out</strong> at ~spot on short contracts.</li>
        <li>"Internal use could eventually consume most" was a Clear Street paraphrase, not a Musk quote.</li></ul></div></details>
      <details class="tbl"><summary>Glossary (${GLOSSARY.length} terms)</summary><div class="tw" style="padding:4px 13px">${GLOSSARY.map(g => `<div class="gl"><b>${g[0]}</b><span>${g[1]}</span></div>`).join('')}</div></details>`,
    n:'Primary: SpaceX Q3 2026 release and 10-Q, Q2 2026 10-Q, 424B4 (Jun 12 2026), Q2 (Aug 4 2026) and Q3 (Oct 20 2026) call transcripts. Sell-side: UBS, Needham, Clear Street ×2, Wells Fargo ×2, Deutsche Bank, Mizuho, Cestrian, Paragon/Heron, Barclays. Bloomberg SPLC (Nov 12 2026).' })}
  `,
  init(){
    const S = STREET;
    chartBlock($('#src-c'), { labels:S.map(s => s.b), unit:'$ per share', fmt:v => '$' + num(v), rowHead:'Bank', height:'s',
      series:[ { key:'bear', label:'Bear case', color:C.fog, data:S.map(s => s.bear ?? null) },
               { key:'pt', label:'Price target', color:C.steel, data:S.map(s => s.pt) },
               { key:'bull', label:'Bull case', color:C.conn, data:S.map(s => s.bull ?? null) } ],
      tableNote: S.map(s => `<b>${s.b}</b> (${s.d}, ${s.r}${s.prev ? ', from $' + s.prev : ''}): ${s.m}. <i>${s.c}</i>`).join('<br>') });
    const draw = f => { $('#src-q').innerHTML = QUESTIONS.filter(q => f === 'all' || q[1] === f)
      .map(q => `<div class="st"><b>${q[0]}</b><span><span class="tag ${q[1]}">${q[2]}</span></span><span>${q[3]}</span></div>`).join(''); };
    draw('all'); pills('#src-f', draw);
  }
});

/* ───── view: cust ───── */
/* Customers — who pays SpaceX. Frozen data, nothing fetched. $ millions unless stated.
   SOURCES (SEC EDGAR, CIK 1181412; copies in SOURCES/md SOURCES):
     424B4 prospectus, Jun 12 2026 (acc. 0001628280-26-042639) — Note 3 concentration of risk (FY2023–25), Note 3 revenue by
       type (FY2023–25), Business (customer classes, Anthropic Cloud Services Agreements), Note on subsequent events (May 3 2026).
     Q2 2026 Form 10-Q (acc. 0001628280-26-052535) — Note 3 concentration of risk (2Q26/2Q25, 6M), Item 1A risk factor.
     Q3 2026 Form 10-Q (acc. 0001628280-26-066880) — Note 3 concentration of risk (3Q26/3Q25, 9M), accounts receivable,
       Note 2 cloud services arrangements, MD&A (SI revenue).
     Q3 2026 earnings release and call (Oct 20 2026); Q2 2026 call (Aug 4 2026) — calls quoted verbatim from
       research-summit docs/calls/SPCX-latest.md and SPCX.md.
     Needham, "Launch King Secures Its Rule in Orbital Infrastructure" (Jul 7 2026) — Google and Reflection AI terms (not in
       any SpaceX filing we hold). MT Newswires, Nov 6 2026 — Musk on X about the government share of revenue (press).
   Numbers reused from the research portal (rs-spcx: js/segments-data/spcx.js, js/results-data/spcx.js), re-checked against
   the filings on Nov 25 2026. Who Customer A and Customer B are is OUR inference; the filings do not name them. */
(function(){
  /* Concentration of risk — % of consolidated revenue (filings, verbatim figures). null = below 10% ("*" in the filing). */
  const CUST_Q = { labels:['2Q25','3Q25','2Q26','3Q26'], rev:[4071, 5576, 7814, 14575],      // revenue: 10-Qs / Q3 release
                   a:[16.7, 23.9, 18.3, 16.6], b:[null, null, 19.5, 34.5] };                  // Q2 10-Q · Q3 10-Q Note 3
  const CUST_Y = { labels:['FY2023','FY2024','FY2025'], rev:[10387, 14015, 18674],          // 424B4
                   a:[25.2, 24.2, 20.9], b:[null, null, null] };                              // 424B4 Note 3 (only Customer A > 10%)
  const CUST_YTD = { '6M 2025':[19.9, null], '6M 2026':[17.9, 12.2], '9M 2025':[21.6, null], '9M 2026':[17.3, 24.2] };   // [A, B]

  /* Revenue by line — 424B4 Note 3 (FY2025) and Q1 prospectus + Q2/Q3 10-Q (9M 2026 = 1Q26 + 2Q26 + 3Q26). Both add to total revenue. */
  const CUST_LINES = [
    ['Starlink consumer',                  7208, 7754],
    ['Starlink enterprise & government',   4179, 5042],
    ['Launch services',                    2576, 2108],
    ['Launch & development',               1510, 1240],
    ['Advertising (X)',                    1844, 1248],
    ['SI solutions & infrastructure',      1357, 9691]
  ];
  const CUST_TOT = [18674, 27083];

  const pct1 = v => v == null ? 'below 10%' : v.toFixed(1) + '%';
  const tagF = '<span class="tag ok">Filing</span>', tagI = '<span class="tag wait">Our inference</span>',
        tagS = '<span class="tag n">Sell-side</span>', tagP = '<span class="tag open">Press</span>', tagC = '<span class="tag n">Call</span>';

  registerView({ id:'cust',
    html: `
    <p class="lede">Two unnamed customers paid <strong>more than half of 3Q26 revenue</strong>. One of them, a single compute customer,
    paid <strong>34.5%</strong> on contracts either side can end on 90 days’ notice. Below them sits a broad base of Starlink subscribers,
    enterprises, governments and launch customers.</p>

    <div class="ov-kpis mx-kpis">
      ${tile('Customer B · 3Q26', '34.5%', 'Of group revenue, SI only (Q3 10-Q). 19.5% in 2Q26')}
      ${tile('Customer A · 3Q26', '16.6%', 'All three segments. 20.9% of FY2025 (424B4)')}
      ${tile('Two customers · 3Q26', '51.1%', 'A + B; no other customer above 10%')}
      ${tile('Receivables', '27.7%', 'Owed by one customer at Sep 30 2026 (Q3 10-Q)')}
    </div>

    ${sec({ t:'Concentration: two customers, neither named', s:'The filing gives shares; who they are is our inference',
      ctl:`<div class="ctls">${seg('cust-p','Period',[['q','Quarters'],['y','Full years']],'q')}${seg('cust-u','Show',[['pct','% of revenue'],['usd','Implied $']],'pct')}</div>`,
      b:`<div id="cust-c"></div>
        <div class="cols2" style="margin-top:22px">
          <div>
            <div class="pt">What the 10-Q says <span class="tag ok">Filing · verbatim</span></div>
            <blockquote>“Revenue from Customer A relates to all three segments and revenue from Customer B relates to the SI segment.
            No other customers represented more than 10% of consolidated revenue during the three and nine months ended September 30, 2026 and 2025.
            As of September 30, 2026, one customer represented 27.7% of Accounts receivable, net. No customer represented 10% or more
            of Accounts receivable, net as of December 31, 2025.”<span class="w">Q3 2026 Form 10-Q, Note 3, Concentration of risk</span></blockquote>
            <blockquote style="margin-top:10px">“In addition, a significant portion of our AI infrastructure revenue is concentrated in a small number of customers.
            Our cloud services agreements generally provide for monthly fees and, after an initial period inclusive of capacity ramp
            (generally, a number of months), may be terminated by either party upon 90 days’ notice.”<span class="w">Q2 2026 Form 10-Q, Item 1A, Risk factors</span></blockquote>
          </div>
          <div>
            <div class="pt">Who they probably are ${tagI}</div>
            <ul class="pl">
              <li><strong>Customer A fits the U.S. government.</strong> It buys from all three segments (launches, Starlink and Starshield, SI), and its share has fallen from 25.2% (FY2023) to 16.6% (3Q26) as compute revenue grew. Musk said on X that government will be <strong>under 10% of revenue in 4Q26</strong> and under 5% a year later (MT Newswires, Nov 6 2026, press).</li>
              <li><strong>Customer B fits Anthropic.</strong> It is SI only, it first crossed 10% in 2Q26 when the Anthropic agreements began ramping, and no other named compute contract is large enough.</li>
              <li><strong>One check does not close.</strong> 34.5% of 3Q26 revenue is about $5.0B, more than three months of Anthropic’s $1.25B monthly fee ($3.75B). The Q3 10-Q cites “signing additional contracts during the period”. Either Anthropic’s contracts grew after the prospectus, or Customer B is someone else. The filings do not say.</li>
            </ul>
          </div>
        </div>`,
      n:'Shares: 424B4 Note 3 (FY2023–FY2025), Q2 2026 10-Q and Q3 2026 10-Q Note 3. Year-to-date: Customer A 19.9% (6M25), 17.9% (6M26), 21.6% (9M25), 17.3% (9M26); Customer B 12.2% (6M26), 24.2% (9M26). First and fourth quarters are not disclosed. "Implied $" is our arithmetic (share × reported revenue). Identities are our inference, not disclosures.' })}

    ${sec({ t:'What each top customer buys', s:'The two the filings size, then the compute customers named anywhere',
      b:`<div class="tw txt">${table(['Customer','What it buys','Share / size','Source','Basis'], [
        ['<b>Customer A</b><br><span style="color:var(--mu)">inferred: U.S. government</span>', 'Launches, Starlink and Starshield, and SI. All three segments (filing).', '20.9% of FY2025 (~$3.9B)<br>16.6% of 3Q26 (~$2.4B)', '424B4 Note 3; Q3 2026 10-Q Note 3', tagF + ' share<br>' + tagI + ' identity'],
        ['<b>Customer B</b><br><span style="color:var(--mu)">inferred: Anthropic</span>', 'SI only. By size, reserved GPU capacity at Colossus.', '19.5% of 2Q26 (~$1.5B)<br>34.5% of 3Q26 (~$5.0B)', 'Q2 and Q3 2026 10-Q Note 3', tagF + ' share<br>' + tagI + ' identity'],
        ['<b>Anthropic</b>', '~325,000 NVIDIA GPUs at Colossus and Colossus II', '$1.25B a month through May 2029', '424B4, Business', tagF],
        ['<b>Google</b>', '~110,000 NVIDIA GPUs plus CPUs, memory and infrastructure', '$920M a month, Oct 2026 to Jun 2029', 'Needham (Jul 7 2026); named on the Q2 2026 call', tagS + ' terms<br>' + tagC + ' name'],
        ['<b>Reflection AI</b>', 'NVIDIA GB300 capacity at Colossus 2', '$150M a month from Jul 1 2026', 'Needham (Jul 7 2026), press reports', tagP],
        ['<b>Named enterprises</b>', 'Starlink for fleets: United Airlines, Carnival, Maersk, John Deere', 'Not disclosed', '424B4, Business', tagF],
        ['<b>Mobile carriers</b>', 'Starlink Mobile: T-Mobile, One NZ, Optus, Telstra, Rogers, KDDI and others', 'Not disclosed', '424B4, Business', tagF]
      ])}</div>`,
      n:'Shares are the filings’; dollar sizes in brackets are our arithmetic on reported revenue. The Google and Reflection AI terms come from Needham’s initiation (Jul 7 2026), which cites SpaceX filings we have not been able to match. They are not in the 424B4 or the two 10-Qs. Google is named as a compute customer on the Q2 2026 call (Aug 4 2026).' })}

    ${sec({ t:'Customer classes and the revenue they pay', s:'FY2025 was before the compute contracts; nine months of 2026 are not',
      ctl:`<div class="ctls">${seg('cust-cu','Show',[['usd','$'],['pct','% of revenue']],'usd')}</div>`,
      b:`<div id="cust-l"></div>
        <div class="tw txt" style="margin-top:18px">${table(['Class','Who (named in the filings)','How they pay','Revenue line'], [
          ['<b>Consumers</b>', 'Residential and Roam subscribers: 13.6M at Sep 30 2026', '“a monthly subscription fee, which varies based on geographic market and download speed, plus typically a one-time upfront terminal cost”', 'Starlink consumer'],
          ['<b>Enterprises, airlines and ships</b>', 'United Airlines, Carnival, Maersk, John Deere. About 12,000 planes contracted (Q3 call)', '“a combination of subscriptions, data consumption, capacity, or other pricing models”', 'Starlink enterprise & government'],
          ['<b>Governments and defense</b>', 'U.S. government (Starshield, national-security launches, NASA); FEMA, NOAA and several foreign governments', '“long term contracts for Starshield”; fixed-price launch contracts', 'Starlink enterprise & government; Launch lines'],
          ['<b>Mobile carriers</b>', 'T-Mobile, One NZ, Optus, Telstra, Rogers, KDDI, Salt, Entel, Kyivstar, VMO2', '“either a fixed fee or a per-mobile user fee-based amount”', 'Starlink enterprise & government'],
          ['<b>Launch customers</b>', 'NASA, the NRO, Axiom Space, SES, Eutelsat, OneWeb', '“based on the type of rocket, mass to orbit, size of payload, and type of service”', 'Launch services; Launch & development'],
          ['<b>AI labs</b>', 'Anthropic (424B4), Google (Q2 call), Reflection AI (press)', 'Fixed monthly fees for reserved compute capacity (Q3 10-Q, Note 2)', 'SI solutions & infrastructure'],
          ['<b>Advertisers</b>', 'Advertisers on X', 'Ad products displayed on X', 'Advertising (X)'],
          ['<b>Grok, X and Cursor users</b>', 'Consumers and enterprises; Cursor from Aug 14 2026 ($608M in 3Q26)', 'Subscriptions; license-, consumption- or outcome-based pricing for Grok Enterprise', 'SI solutions & infrastructure']
        ])}</div>`,
      n:'Revenue lines: 424B4 Note 3 (FY2025, adds to $18,674M) and the 1Q26 interim statements, Q2 and Q3 2026 10-Q (9M 2026, adds to $27,083M). Enterprise, airline, maritime, government and carrier revenue share one line; SpaceX does not split it. Quoted pricing text: 424B4, Business. Customer names: 424B4, except Google (Q2 2026 call), Reflection AI (press) and the planes figure (Q3 2026 call, Oct 20 2026).' })}

    ${sec({ t:'The compute contracts', s:'Large, short and cancellable by either side. Only Anthropic’s terms are in a filing',
      b:`<div class="tw txt">${table(['Customer','Signed','Fee','Capacity','Term and exit','Source'], [
          ['<b>Anthropic</b>', 'May 3 2026', '$1.25B a month', '~325,000 NVIDIA GPUs, Colossus and Colossus II', 'Through May 2029; ramp in May and June 2026 at a reduced fee. “After the initial three-month period, the agreements may be terminated by either party upon 90 days’ notice.”', '424B4, Business and subsequent events ' + tagF],
          ['<b>Google</b>', 'Jun 5 2026', '$920M a month (~$29.7B headline)', '~110,000 NVIDIA GPUs', 'Oct 2026 to Jun 2029. Delivery deadline Sep 30 2026, then a one-month grace before Google may terminate or take less capacity at a lower fee. Either side may exit on 90 days’ notice after Dec 31 2026.', 'Needham, Jul 7 2026 ' + tagS],
          ['<b>Reflection AI</b>', 'Jun 22 2026', '$150M a month (~$6.3B to 2029)', 'NVIDIA GB300, Colossus 2', 'From Jul 1 2026. 90 days’ notice by either side after an initial three months.', 'Needham, Jul 7 2026; press ' + tagP]
        ])}</div>
        <div class="ov-kpis mx-kpis" style="margin-top:18px">
          ${tile('Three contracts, per month', '$2.3B', '~$27.8B a year at full fee (our sum; Google and Reflection unverified)')}
          ${tile('Backlog · Sep 30 2026', '$63B', '$17.5B already deferred revenue; ~$42B within a year')}
          ${tile('Backlog · Dec 31 2025', '$28.4B', 'Before any compute contract (424B4)')}
        </div>
        <div class="q" style="margin-top:18px">
          <blockquote>“Certainly, as you know, we’ve already announced some previous deals with Google and Anthropic that start to ramp either later this quarter or in October.”<span class="w">Bret Johnsen, CFO · Q2 2026 call, Aug 4 2026</span></blockquote>
          <blockquote>“And obviously, our approach is to rent at effectively the spot market rate as opposed to sign these long-term deals. […] We see them renewing at higher dollars per watt, not lower dollars per watt.”<span class="w">Elon Musk, CEO · Q3 2026 call, Oct 20 2026</span></blockquote>
          <blockquote>“We ended the quarter with substantial backlog totaling $63 billion as of September 30, of which $17.5 billion was recognized as deferred revenue. Approximately $42 billion of this backlog is expected to be recognized within the next year.”<span class="w">Bret Johnsen, CFO · Q3 2026 call, Oct 20 2026</span></blockquote>
        </div>`,
      n:'Anthropic: 424B4 (Jun 12 2026), Business and the subsequent-events note. Google and Reflection AI: Needham initiation (Jul 7 2026), not in the 424B4 or the Q2 and Q3 2026 10-Qs. Whether Google’s Sep 30 2026 delivery deadline was met is not disclosed. Cloud services are recognised as fixed monthly fees over time (Q3 2026 10-Q, Note 2). Backlog: Q3 2026 call and 424B4 Note 3. Calls quoted verbatim.' })}
    `,
    init(){
      /* (a) concentration chart */
      let per = 'q', unit = 'pct';
      const mkA = () => {
        const d = per === 'q' ? CUST_Q : CUST_Y;
        const val = arr => unit === 'pct' ? arr : arr.map((v, i) => v == null ? null : Math.round(v / 100 * d.rev[i]));
        return { labels:d.labels, rowHead:'Period', height:'s', stacked:true, total:true,
          unit: unit === 'pct' ? '% of revenue' : '$M, implied',
          fmt: unit === 'pct' ? (v => v == null ? 'below 10%' : num(v, 1) + '%') : (v => v == null ? 'below 10%' : usd(v)),
          series:[ { key:'a', label:'Customer A (all segments)', color:C.steel, data:val(d.a), stack:'s' },
                   { key:'b', label:'Customer B (SI only)', color:C.si, data:val(d.b), stack:'s' } ],
          tableNote: per === 'q'
            ? '1Q and 4Q shares are not disclosed. Year-to-date: ' + Object.entries(CUST_YTD).map(([k, v]) => k + ' A ' + pct1(v[0]) + ', B ' + pct1(v[1])).join(' · ') + '.'
            : 'In FY2023–FY2025 only Customer A crossed 10% of revenue (424B4 Note 3).' };
      };
      const blkA = chartBlock($('#cust-c'), mkA());
      pills('#cust-p', v => { per = v; blkA.set(mkA()); });
      pills('#cust-u', v => { unit = v; blkA.set(mkA()); });

      /* (c) revenue by line */
      const mkL = u => ({ labels:CUST_LINES.map(r => r[0]), horizontal:true, height:'', rowHead:'Revenue line',
        unit: u === 'pct' ? '% of revenue' : '$M',
        fmt: u === 'pct' ? (v => num(v, 1) + '%') : (v => usd(v)),
        series:[ { key:'y', label:'FY2025', color:C.fog, data:CUST_LINES.map(r => u === 'pct' ? +(r[1] / CUST_TOT[0] * 100).toFixed(1) : r[1]) },
                 { key:'n', label:'9M 2026', color:C.deep, data:CUST_LINES.map(r => u === 'pct' ? +(r[2] / CUST_TOT[1] * 100).toFixed(1) : r[2]) } ],
        tableNote:'Total revenue: FY2025 $18,674M; 9M 2026 $27,083M. SI solutions & infrastructure in 9M 2026 includes compute rental, Grok and X subscriptions, data licensing and $608M from Cursor.' });
      const blkL = chartBlock($('#cust-l'), mkL('usd'));
      pills('#cust-cu', v => blkL.set(mkL(v)));
    }
  });
})();

/* ───── view: segx ───── */
/* Segment economics — how each segment makes (or loses) money. Frozen data, nothing fetched. $ millions unless stated.
   SOURCES (SEC EDGAR, CIK 1181412; copies in SOURCES/md SOURCES):
     424B4 prospectus, Jun 12 2026 — Note 19 segments (FY2023–FY2025, 1Q25, 1Q26), statements of operations, Note 14 EPS,
       Adjusted EBITDA reconciliations by segment (share-based compensation), MD&A description of segment costs, key metrics.
     Q2 2026 Form 10-Q and earnings release (Aug 4 2026); Q3 2026 Form 10-Q and earnings release (Oct 20 2026) — segment
       operating and financial data (incl. share-based compensation by segment), statements of operations, key business metrics.
     Calls: Q2 2026 (Aug 4 2026) and Q3 2026 (Oct 20 2026), quoted verbatim from research-summit docs/calls/SPCX.md and
       SPCX-latest.md.
   Data reused from the research portal (rs-spcx): js/overviews/spcx-bl-data.js (SPCX_SEG_Y / SPCX_SEG_Q segment cost split,
   SPCX_OPEX functional lines) and js/results-data/spcx.js (segment adj. EBITDA, KPIs). 2Q25 = 9M25 less 1Q25 and 3Q25;
   4Q25 = FY2025 less the nine months. In every row rev − cor − rnd − sga − oth = oi, and segments add to the consolidated
   lines. SI FY2023 operating income is (3,973), a loss, per the 424B4 (Bloomberg shows it with the wrong sign). */
(function(){
  const SX_Q = ['1Q25','2Q25','3Q25','4Q25','1Q26','2Q26','3Q26'];
  const SX_Y = ['FY2023','FY2024','FY2025'];
  const SX_SEGS = [ ['space','Space'], ['conn','Connectivity (Starlink)'], ['si','SI (AI & compute)'] ];

  /* Segment P&L by cost line: rev, cor (cost of revenue), rnd, sga, oth (restructuring + impairment), oi (operating income) */
  const SX_SEG = {
    q:{ space:{ rev:[865,746,1666,809,619,962,1767], cor:[297,330,477,248,281,329,435], rnd:[526,694,849,935,930,1076,1225], sga:[88,87,81,93,70,99,114], oth:[24,5,0,9,0,0,0], oi:[-70,-370,259,-476,-662,-542,-7] },
        conn: { rev:[2475,2587,3097,3228,3257,4291,5248], cor:[1214,1400,1657,1650,1651,2060,2368], rnd:[123,142,141,169,205,294,188], sga:[105,121,109,133,213,281,325], oth:[0,0,0,0,0,0,0], oi:[1033,924,1190,1276,1188,1656,2367] },
        si:   { rev:[727,738,813,923,818,2561,7560], cor:[451,552,571,604,456,1106,2675], rnd:[908,1122,1301,1733,2379,2178,3183], sga:[300,398,385,744,463,532,1268], oth:[4,190,278,15,-11,2,3], oi:[-936,-1524,-1722,-2173,-2469,-1257,431] } },
    y:{ space:{ rev:[3557,3796,4086], cor:[1669,1541,1352], rnd:[1538,1835,3004], sga:[351,375,349], oth:[0,24,38], oi:[-1,21,-657] },
        conn: { rev:[3869,7599,11387], cor:[2786,4768,5921], rnd:[381,453,575], sga:[233,333,468], oth:[0,39,0], oi:[469,2006,4423] },
        si:   { rev:[2961,2620,3201], cor:[1655,1687,2178], rnd:[186,1176,5064], sga:[1081,1105,1827], oth:[4012,213,487], oi:[-3973,-1561,-6355] } }
  };
  /* Segment adjusted EBITDA (company definition) — 424B4, Q2/Q3 releases; 4Q25 derived. Segments add to company adj. EBITDA. */
  const SX_EB = {
    q:{ space:[224,-93,674,-152,-351,-205,357], conn:[1618,1583,1923,2044,2087,2597,3499], si:[-112,-276,-428,-421,-609,1146,4953] },
    y:{ space:[997,1154,653], conn:[1602,3849,7168], si:[1222,347,-1237] }
  };
  /* Consolidated functional expense lines — 424B4 statements of operations; Q2/Q3 10-Q; 4Q25 derived. otherOpex = restructuring + impairment + other. */
  const SX_OPEX = {
    q:{ rev:[4067,4071,5576,4960,4694,7814,14575], cor:[1962,2282,2705,2502,2388,3495,5478], rnd:[1557,1958,2291,2837,3514,3548,4596], sga:[493,606,575,970,746,912,1707], oth:[28,195,278,24,-11,2,3] },
    y:{ rev:[10387,14015,18674], cor:[6110,7996,9451], rnd:[2105,3464,8643], sga:[1665,1813,2644], oth:[4012,276,525] }
  };
  /* Key business metrics — 424B4 and Q2/Q3 2026 10-Q / release. 4Q25 derived where noted; ARPU 4Q25 not disclosed. */
  const SX_KPI = {
    q:{ subs:[5.0,6.0,7.2,8.9,10.3,12.0,13.6], arpu:[86,85,83,null,66,66,69], launches:[38,46,44,42,40,38,35], cust:[12,9,15,7,7,10,12],
        mto:[450,652,525,586,556,485,476], mw:[300,400,600,800,1000,1400,1700] },
    y:{ subs:[2.3,4.4,8.9], arpu:[99,91,81], launches:[98,138,170], cust:[33,45,43], mto:[1210,1699,2213], mw:[0,300,800] }
  };
  /* Share-based compensation by segment — Adjusted EBITDA reconciliations: 424B4 (FY2023–25) and Q3 2026 release (9M).
     "acq" = share-based compensation related to acquisitions (Cursor, closed Aug 14 2026), shown separately by the company. */
  const SX_SBC = { labels:['FY2023','FY2024','FY2025','9M 2025','9M 2026'], rev:[10387,14015,18674,13714,27083],
    space:[427,472,515,383,503], conn:[249,296,369,270,398], si:[3,16,1063,391,1715], acq:[0,0,0,0,1217] };
  /* Weighted-average shares, millions — 424B4 statements of operations and Note 14; Q3 2026 release. */
  const SX_SHARES = [
    ['FY2023', 2759, 2759, 'Loss year: diluted equals basic'],
    ['FY2024', 2848, 9956, 'Profitable year: diluted adds 6,771M from the assumed conversion of the redeemable convertible preferred, plus options and RSUs (424B4 Note 14)'],
    ['FY2025', 2926, 2926, 'Loss year. Pro forma for the preferred conversion: 6,723M (424B4)'],
    ['9M 2025', 2915, 2915, 'Loss period'],
    ['9M 2026', 7274, 7274, 'xAI merger (Feb 2026) and IPO (Jun 2026) inside the period'],
    ['3Q26', 11942, 12475, 'First full quarter after the IPO; Cursor closed Aug 14 2026']
  ];

  /* Verbatim 424B4 descriptions of each segment's cost of revenue (MD&A, Description of Our Segments) */
  const SX_COSTDEF = {
    space:'Space segment’s cost of revenue includes second stages flown related to the Company’s Falcon 9 and Falcon Heavy launches, launch operations and overhead, depreciation (inclusive of booster, Merlin engine, and fairing depreciation), employee compensation costs (including salaries, benefits, and share-based compensation) for our operations teams, launch testing and overhead, engineering costs, inventory excess and obsolescence, shared costs incurred in the production of launch hardware, and ongoing product support.',
    conn:'Connectivity segment’s cost of revenue includes depreciation (inclusive of launch, satellite, and ground infrastructure costs), Starlink Kit costs, shipping and handling costs, ground operating expenses, employee compensation costs (including salaries, benefits, and share-based compensation) for our engineering and operations teams, payment processor fees, warranty expense, inventory excess and obsolescence, and customs and duties.',
    si:'AI segment’s cost of revenue includes infrastructure costs, revenue share expenses, payment processor fees, payments to creators, amortization of acquired intangible assets, and allocated labor and overhead costs.'
  };
  const SX_RNDDEF = {
    space:'Space segment’s research and development (“R&amp;D”) expenses mainly relate to the development, build, and testing of Starship.',
    conn:'Connectivity segment’s R&amp;D expenses mainly relate to the development, build, and testing of our next-generation satellites, Starlink Kits, and ground infrastructure.',
    si:'AI segment’s R&amp;D expenses mainly relate to the training of Grok, our leading frontier model, development, build, and testing of our next-generation AI-enabled products and data center costs to train AI-enabled products.'
  };

  const SEGC = { space:C.space, conn:C.conn, si:C.si };
  const pctOf = (a, b) => a.map((v, i) => (v == null || !b[i]) ? null : Math.round(v / b[i] * 1000) / 10);
  const pfmt = v => v == null ? '—' : (v < 0 ? '−' : '') + Math.abs(v).toFixed(1) + '%';
  const last = a => a[a.length - 1];

  registerView({ id:'segx',
    html: `
    <p class="lede">Starlink earns the money. <strong>SI</strong> turned profitable in 3Q26 once its GPUs were rented out instead of used for training.
    <strong>Space</strong> spends its revenue on Starship development and books nothing for the Starlink launches that fill most of its manifest.</p>

    <div class="ov-kpis mx-kpis">
      ${tile('Connectivity · 3Q26', usd(last(SX_SEG.q.conn.oi)), 'Operating income, ' + pfmt(last(SX_SEG.q.conn.oi) / last(SX_SEG.q.conn.rev) * 100) + ' margin')}
      ${tile('SI · 3Q26', usd(last(SX_SEG.q.si.oi)), 'Operating income; $1.6B before $1.2B of Cursor stock pay')}
      ${tile('Space · 3Q26', usd(last(SX_SEG.q.space.oi)), 'R&amp;D (mostly Starship) ' + usd(last(SX_SEG.q.space.rnd)) + ' on ' + usd(last(SX_SEG.q.space.rev)) + ' revenue')}
      ${tile('Company · 3Q26', usd(last(SX_OPEX.q.rev) - last(SX_OPEX.q.cor) - last(SX_OPEX.q.rnd) - last(SX_OPEX.q.sga) - last(SX_OPEX.q.oth)), 'Operating income; adj. EBITDA ' + usd(8809))}
    </div>

    ${sec({ t:'Revenue and profit by segment', s:'Adjusted EBITDA leaves out depreciation and stock pay; operating income does not',
      ctl:`<div class="ctls">${seg('segx-p','Period',[['q','Quarterly'],['y','Annual']],'q')}${seg('segx-m','Metric',[['rev','Revenue'],['eb','Adj. EBITDA'],['oi','Operating income'],['ebm','EBITDA margin'],['oim','Operating margin']],'rev')}</div>`,
      b:`<div id="segx-a"></div>`,
      n:'424B4 prospectus (Jun 12 2026), Note 19 and Adjusted EBITDA reconciliations (FY2023–FY2025, 1Q25, 1Q26); Q2 and Q3 2026 10-Q and earnings releases (Aug 4 and Oct 20 2026). 2Q25 and 4Q25 are derived from year-to-date totals. Adjusted EBITDA is the company’s definition (excludes D&amp;A, share-based compensation, restructuring and impairment) and is not GAAP. SI was called “AI” until the Q3 2026 10-Q.' })}

    ${sec({ t:'Where each segment’s costs go', s:'Bars are the four cost lines; when they pass the revenue line the segment loses money',
      ctl:`<div class="ctls">${seg('segx-cs','Segment',SX_SEGS.map(s => [s[0], s[1].split(' (')[0]]),'si')}${seg('segx-cp','Period',[['q','Quarterly'],['y','Annual']],'q')}${seg('segx-cu','Show',[['usd','$'],['pct','% of revenue']],'usd')}</div>`,
      b:`<div id="segx-b"></div><div id="segx-bd"></div>`,
      n:'Segment cost split from the segment note: 424B4 Note 19 (FY2023–FY2025, 1Q25, 1Q26) and the Q3 2026 earnings release (3Q25, 2Q26, 3Q26); 2Q25 and 4Q25 derived. Other = restructuring and impairment (FY2023 SI: $3,775M impairment of X intangibles and $237M restructuring). Starlink launches earn Space no revenue; their cost is capitalised into satellites and reaches Connectivity as depreciation (424B4).' })}

    ${sec({ t:'Operating metrics by segment', s:'The volumes behind the revenue, as the company defines them',
      ctl:`<div class="ctls">${seg('segx-kk','Metric',[['subs','Starlink subscribers'],['arpu','ARPU'],['launches','Launches'],['mto','Mass to orbit'],['mw','Compute']],'subs')}${seg('segx-kp','Period',[['q','Quarterly'],['y','Annual']],'q')}</div>`,
      b:`<div id="segx-c"></div>
        <div class="tw txt" style="margin-top:18px">${table(['Metric','Segment','Company definition (verbatim)','3Q26','FY2025'], [
          ['<b>Starlink consumer subscribers</b>', 'Connectivity', '“We define a Starlink consumer subscriber as a unique service line that is directly assigned to a Starlink.com account registered to a person or entity that does not have a direct, negotiated agreement with the Starlink sales team. […] We calculate Starlink consumer subscribers for a period as the number of unique service lines at the end of the period.”', '13.6M', '8.9M'],
          ['<b>Consumer ARPU</b>', 'Connectivity', '“We calculate consumer ARPU as service revenue generated from Starlink consumer subscribers during the period divided by (i) the average number of Starlink consumer subscribers during the period and by (ii) the number of months in the period.”', '$69 a month', '$81 a month'],
          ['<b>Launches</b>', 'Space', '“Launches in a period represent the sum of all successful orbital and flight tests across our rockets, including internal Starlink deployments, development tests, and launches for our third-party customers, and excluding any cancellations or scrubs that occurred in that period.”', '35', '170'],
          ['<b>Customer launches</b>', 'Space', '“We designate a launch as a “customer launch” if an external customer payload constitutes the primary payload […]. To date, all Starship launches have been classified as internal.”', '12', '43'],
          ['<b>Mass to orbit</b>', 'Space', '“Mass to orbit is the total kilograms of payload that we deploy to orbit in a given period […]. We calculate this metric by summing verified mass, including Starlink satellites, customer payloads, and development cargo, from all successful orbital and flight tests.”', '476 t', '2,213 t'],
          ['<b>Nameplate compute</b>', 'SI', '“We calculate nameplate compute for a period as the number of GPUs installed in our data centers at the end of the period multiplied by their respective all-in power. Nameplate compute reflects installed capacity and does not represent actual power consumption or utilization.”', '1,700 MW', '800 MW']
        ])}</div>`,
      n:'Key business metrics: 424B4 (FY2023–FY2025, 1Q) and Q2 and Q3 2026 10-Q, Item 2 (definitions verbatim from the Q3 2026 10-Q). Customer launches in 2Q and 4Q and mass to orbit in 4Q25 derived from year-to-date totals; ARPU for 4Q25 not disclosed. SpaceX publishes no price per launch, no cost per subscriber and no compute utilisation. Management guides to 2.5–3 GW of compute at end-2026 (Q3 2026 call).' })}

    ${sec({ t:'Company cost lines and what drives them', s:'Training compute is R&amp;D; rented compute is cost of revenue, so the mix moves cost between the two',
      ctl:`<div class="ctls">${seg('segx-dp','Period',[['q','Quarterly'],['y','Annual']],'q')}${seg('segx-du','Show',[['usd','$'],['pct','% of revenue']],'pct')}</div>`,
      b:`<div id="segx-d"></div>
        <div class="q">
          <blockquote>“Connectivity gross profits doubled year-over-year with gross margins of 55%, including a one-time benefit of roughly 3% primarily driven by tariff refunds in the quarter.”<span class="w">Bret Johnsen, CFO · Q3 2026 call, Oct 20 2026 · cost of revenue</span></blockquote>
          <blockquote>“We also expect total company gross margins in Q4 to be more consistent with the second quarter, given some one-time benefits in customer mix that we highlighted in Q3.”<span class="w">Bret Johnsen, CFO · Q3 2026 call, Oct 20 2026 · cost of revenue</span></blockquote>
          <blockquote>“Segment costs and expenses rose $389 million year-over-year, and we continued to accelerate R&amp;D investments in our Starship program.”<span class="w">Bret Johnsen, CFO · Q2 2026 call, Aug 4 2026 · R&amp;D (Space)</span></blockquote>
        </div>`,
      n:'Consolidated statements of operations: 424B4 (FY2023–FY2025, 1Q25, 1Q26), Q2 and Q3 2026 10-Q; 4Q25 derived. Cost of revenue is reported as one total, with no split by component. Restructuring, impairment &amp; other is revenue less the three lines less operating income (FY2023: $3.8B impairment of X intangibles). SG&amp;A in 3Q26 includes Cursor (closed Aug 14 2026). Calls quoted verbatim.' })}

    ${sec({ t:'Stock-based pay and the share count', s:'Adjusted EBITDA excludes stock pay; the Cursor awards add about $23.4B over roughly three years',
      ctl:`<div class="ctls">${seg('segx-eu','Show',[['usd','$'],['pct','% of revenue']],'usd')}</div>`,
      b:`<div class="cols2">
          <div id="segx-e"></div>
          <div>
            <div class="pt">Weighted-average shares (millions)</div>
            <div class="tw txt">${table(['Period','Basic','Diluted','Why it moved'], SX_SHARES.map(r => [r[0], num(r[1]), num(r[2]), r[3]]))}</div>
          </div>
        </div>
        <div class="q">
          <blockquote>“SI segment operating income was $431 million, but excluding the $1.2 billion of stock-based compensation expense related to the Cursor acquisition, the segment delivered $1.6 billion of operating profit just in Q3.”<span class="w">Bret Johnsen, CFO · Q3 2026 call, Oct 20 2026</span></blockquote>
          <blockquote>“These equity awards will be recognized as stock-based compensation over roughly the next three-year vesting period.”<span class="w">Bret Johnsen, CFO · Q3 2026 call, Oct 20 2026</span></blockquote>
        </div>`,
      n:'Share-based compensation by segment: 424B4 Adjusted EBITDA reconciliations (FY2023–FY2025) and Q3 2026 earnings release (9M 2025, 9M 2026; acquisition awards shown separately, $1,217M in 3Q26). Value of Cursor awards attributable to post-acquisition service: $23.4B, subject to forfeitures (Q3 2026 release). Shares: 424B4 statements of operations and Note 14; Q3 2026 release. Per-share figures before 2026 are not comparable: the xAI merger (Feb 2026) and the IPO (Jun 2026) changed the share base.' })}
    `,
    init(){
      /* (a) revenue / EBITDA / operating income by segment */
      let ap = 'q', am = 'rev';
      const mkA = () => {
        const L = ap === 'q' ? SX_Q : SX_Y, S = SX_SEG[ap], E = SX_EB[ap];
        const tot = k => L.map((_, i) => SX_SEGS.reduce((a, [s]) => a + (k === 'eb' ? E[s][i] : S[s][k][i]), 0));
        const lvl = { rev:s => S[s].rev, eb:s => E[s], oi:s => S[s].oi };
        if(am === 'rev' || am === 'eb' || am === 'oi'){
          return { labels:L, rowHead:'Period', stacked: am === 'rev', total:true, unit:'$M', fmt:v => usd(v), height:'',
            series: SX_SEGS.map(([s, l]) => ({ key:s, label:l, color:SEGC[s], data:lvl[am](s), stack:'a' })),
            tableNote: am === 'rev' ? 'Total = consolidated revenue.' : am === 'eb' ? 'Total = company adjusted EBITDA (the segments add to it in every period).' : 'Total = consolidated operating income. FY2023 SI includes $3,775M of impairment of X intangibles.' };
        }
        const num_ = am === 'ebm' ? (s => E[s]) : (s => S[s].oi);
        const totN = am === 'ebm' ? tot('eb') : tot('oi'), totR = tot('rev');
        return { labels:L, rowHead:'Period', stacked:false, total:false, unit:'%', fmt:pfmt, height:'',
          series: SX_SEGS.map(([s, l]) => ({ key:s, label:l, color:SEGC[s], data:pctOf(num_(s), S[s].rev), type:'line' }))
            .concat([{ key:'tot', label:'Company', color:C.grey, data:pctOf(totN, totR), type:'line', dash:true }]),
          tableNote:'Margin = segment ' + (am === 'ebm' ? 'adjusted EBITDA' : 'operating income') + ' ÷ segment revenue. SI’s FY2023 operating margin is −134% (X impairment); Space swings around zero on a small revenue base.' };
      };
      const blkA = chartBlock($('#segx-a'), mkA());
      pills('#segx-p', v => { ap = v; blkA.set(mkA()); });
      pills('#segx-m', v => { am = v; blkA.set(mkA()); });

      /* (b) cost split by segment */
      let bs = 'si', bp = 'q', bu = 'usd';
      const mkB = () => {
        const L = bp === 'q' ? SX_Q : SX_Y, D = SX_SEG[bp][bs], pc = bu === 'pct';
        const v = a => pc ? pctOf(a, D.rev) : a;
        return { labels:L, rowHead:'Period', stacked:true, total:false, height:'', unit: pc ? '% of revenue' : '$M', fmt: pc ? pfmt : (x => usd(x)),
          series:[ { key:'cor', label:'Cost of revenue', color:C.deep, data:v(D.cor), stack:'a' },
                   { key:'rnd', label:'R&D', color:C.sky, data:v(D.rnd), stack:'a' },
                   { key:'sga', label:'SG&A', color:C.fog, data:v(D.sga), stack:'a' },
                   { key:'oth', label:'Restructuring & impairment', color:C.grey, data:v(D.oth), stack:'a' },
                   ...(pc ? [ { key:'line', label:'Operating margin', color:C.neg, data:pctOf(D.oi, D.rev), type:'line', stack:'l' } ]
                          : [ { key:'line', label:'Revenue', color:'#1E2733', data:D.rev, type:'line', stack:'l' },
                              { key:'oi', label:'Operating income', color:C.pos, data:D.oi, type:'line', dash:true, stack:'m' } ]) ],
          tableNote: pc ? 'Cost lines as % of segment revenue; above 100% in total means an operating loss. Operating margin = 100% less the four lines.'
                        : 'Revenue − cost of revenue − R&D − SG&A − restructuring & impairment = operating income, in every period.' };
      };
      const blkB = chartBlock($('#segx-b'), mkB());
      const defB = () => { $('#segx-bd').innerHTML = `<div class="def"><b>Cost of revenue:</b> “${SX_COSTDEF[bs]}”<br><b>R&amp;D:</b> “${SX_RNDDEF[bs]}”<span class="w">424B4, MD&amp;A, Description of Our Segments (verbatim; the 424B4 calls SI “AI”)</span></div>`; };
      defB();
      pills('#segx-cs', v => { bs = v; blkB.set(mkB()); defB(); });
      pills('#segx-cp', v => { bp = v; blkB.set(mkB()); });
      pills('#segx-cu', v => { bu = v; blkB.set(mkB()); });

      /* (c) KPIs */
      let kk = 'subs', kp = 'q';
      const KDEF = {
        subs:{ unit:'millions', fmt:v => v == null ? '—' : num(v, 1) + 'M', ser:[['subs','Starlink consumer subscribers (end of period)',C.conn,'bar']], note:'Connectivity. Excludes managed enterprise and government customers. 4Q25 = year-end figure.' },
        arpu:{ unit:'$ per month', fmt:v => v == null ? '—' : '$' + num(v), ser:[['arpu','Consumer ARPU',C.conn,'line']], note:'Connectivity. Falling as the base moves outside North America; 3Q26 rose 5% on customer mix (Q3 call). 4Q25 not disclosed.' },
        launches:{ unit:'launches', fmt:v => v == null ? '—' : num(v), ser:[['launches','All launches',C.fog,'bar'],['cust','Customer launches (earn Space revenue)',C.steel,'bar']], note:'Space. Internal Starlink launches earn the segment no revenue. Customer launches in 2Q and 4Q derived.' },
        mto:{ unit:'metric tons', fmt:v => v == null ? '—' : num(v) + ' t', ser:[['mto','Mass to orbit',C.space,'bar']], note:'Space. Includes Starlink satellites; 119 t of 3Q26’s 476 t were customer payloads. 4Q25 derived.' },
        mw:{ unit:'MW', fmt:v => v == null ? '—' : num(v) + ' MW', ser:[['mw','Nameplate compute (end of period)',C.si,'bar']], note:'SI. GPUs installed × all-in power; not utilisation. Guide: 2.5–3 GW at end-2026 (Q3 call).' }
      };
      const mkC = () => { const d = KDEF[kk], K = SX_KPI[kp];
        return { labels: kp === 'q' ? SX_Q : SX_Y, rowHead:'Period', height:'s', stacked:false, total:false, unit:d.unit, fmt:d.fmt,
          series:d.ser.map(([k, l, c, t]) => ({ key:k, label:l, color:c, data:K[k], type:t })), tableNote:d.note }; };
      const blkC = chartBlock($('#segx-c'), mkC());
      pills('#segx-kk', v => { kk = v; blkC.set(mkC()); });
      pills('#segx-kp', v => { kp = v; blkC.set(mkC()); });

      /* (d) consolidated functional lines */
      let dp = 'q', du = 'pct';
      const mkD = () => { const L = dp === 'q' ? SX_Q : SX_Y, D = SX_OPEX[dp], pc = du === 'pct', v = a => pc ? pctOf(a, D.rev) : a;
        const oi = D.rev.map((r, i) => r - D.cor[i] - D.rnd[i] - D.sga[i] - D.oth[i]);
        return { labels:L, rowHead:'Period', stacked:true, total:false, height:'', unit: pc ? '% of revenue' : '$M', fmt: pc ? pfmt : (x => usd(x)),
          series:[ { key:'cor', label:'Cost of revenue', color:C.deep, data:v(D.cor), stack:'a' },
                   { key:'rnd', label:'R&D', color:C.sky, data:v(D.rnd), stack:'a' },
                   { key:'sga', label:'SG&A', color:C.fog, data:v(D.sga), stack:'a' },
                   { key:'oth', label:'Restructuring, impairment & other', color:C.grey, data:v(D.oth), stack:'a' },
                   pc ? { key:'line', label:'Operating margin', color:C.neg, data:pctOf(oi, D.rev), type:'line', stack:'l' }
                      : { key:'line', label:'Revenue', color:'#1E2733', data:D.rev, type:'line', stack:'l' } ],
          tableNote: pc ? 'Gross margin = 100% less cost of revenue: 41% in FY2023, 49% in FY2025, 62% in 3Q26. R&D fell from 46% of revenue in FY2025 to 32% in 3Q26 while the dollars kept rising.'
                        : 'Revenue less the four lines = reported operating income in every period.' }; };
      const blkD = chartBlock($('#segx-d'), mkD());
      pills('#segx-dp', v => { dp = v; blkD.set(mkD()); });
      pills('#segx-du', v => { du = v; blkD.set(mkD()); });

      /* (e) stock-based pay */
      const mkE = u => { const pc = u === 'pct', v = a => pc ? pctOf(a, SX_SBC.rev) : a;
        return { labels:SX_SBC.labels, rowHead:'Period', stacked:true, total:true, height:'', unit: pc ? '% of revenue' : '$M', fmt: pc ? pfmt : (x => usd(x)),
          series:[ { key:'space', label:'Space', color:C.space, data:v(SX_SBC.space), stack:'a' },
                   { key:'conn', label:'Connectivity', color:C.conn, data:v(SX_SBC.conn), stack:'a' },
                   { key:'si', label:'SI', color:C.si, data:v(SX_SBC.si), stack:'a' },
                   { key:'acq', label:'Acquisition awards (Cursor)', color:C.grey, data:v(SX_SBC.acq), stack:'a' } ],
          tableNote:'Total = share-based compensation in the Adjusted EBITDA reconciliation: $679M, $784M, $1,947M (FY2023–FY2025); $1,044M (9M 2025); $3,833M (9M 2026, incl. $1,217M of Cursor awards).' }; };
      const blkE = chartBlock($('#segx-e'), mkE('usd'));
      pills('#segx-eu', v => blkE.set(mkE(v)));
    }
  });
})();

/* ───── view: own ───── */
/* Management & ownership — who runs SpaceX, who controls it, what it pays them in stock, and when shares unlock.
   Data constants below are frozen from primary documents (pulled Nov 25 2026). $ millions and millions of shares unless stated.
   424B4 = final prospectus, Jun 11 2026 (filed Jun 12 2026). 10-Q Q2 = quarter to Jun 30 2026. 10-Q Q3 = quarter to Sep 30 2026. */

/* 424B4 "Management" (ages as of May 1 2026), "Composition of Our Board", "Director Independence", "Board Committees" */
const OWN_BOARD = [
  // name, age, role, since, board seat, independent, background
  ['Elon Musk', 54, 'Chief Executive Officer, Chief Technical Officer and Chairman', 'May 2002 (founder)', 'Class B director', false,
   'Also CEO of Tesla (since Oct 2008), Neuralink and The Boring Company; co-founded PayPal and Zip2'],
  ['Gwynne Shotwell', 62, 'President, Chief Operating Officer and Director', 'President & COO since 2008; board since Mar 2009', 'Class B director', false,
   'Joined in 2002 as VP Business Development; earlier Microcosm and The Aerospace Corporation; Polaris board'],
  ['Bret Johnsen', 57, 'Chief Financial Officer', '2011', '—', null,
   'CFO of Mindspeed Technologies 2008–11; Broadcom 1999–2008 (incl. VP and Corporate Controller); CPA'],
  ['Ira Ehrenpreis', 57, 'Director', 'Feb 2026', 'Common Stock director', true,
   'Founder and managing member of DBL Partners (venture capital); Tesla board member'],
  ['Randy Glein', 60, 'Director · audit committee chair', 'Feb 2026 (board observer since 2009)', 'Common Stock director', true,
   'Co-founder and managing partner of DFJ Growth; former CFO of FeedBurner'],
  ['Antonio J. Gracias', 55, 'Director', 'Oct 2010', 'Class B director', false,
   'CEO and CIO of Valor (over $55B AUM), counterparty to the GPU sale-leasebacks; Tesla director 2007–21'],
  ['Donald Harrison', 54, 'Director', 'Feb 2015', 'Class B director', true,
   'President, Global Partnerships and Corporate Development at Google since 2017'],
  ['Steve Jurvetson', 59, 'Director · audit committee', 'Mar 2009', 'Common Stock director', true,
   'Co-founder of Future Ventures; co-founded Draper Fisher Jurvetson; Tesla director 2009–20'],
  ['Luke Nosek', 50, 'Director', 'Jul 2008', 'Class B director', true,
   'Co-founder of Gigafund; co-founded Founders Fund and PayPal']
];

/* 424B4 cover, "Controlled Company Exemption", security-ownership table (after the offering, no over-allotment) and
   "Description of Capital Stock" (as adjusted: 7,380,196,910 Class A + 5,695,668,265 Class B outstanding) */
const OWN_CTRL = {
  shA:7380.2, shB:5695.7,                    // as adjusted after the IPO
  muskA:849.5, muskB:5569.1, muskOpt:350.0,  // beneficial: Class B incl. 350M shares under options exercisable within 60 days of May 1 2026
  muskRestricted:1302.1,                     // restricted Class B (CEO awards), outstanding, voted by Mr. Musk, unvested
  voteCover:82.4, voteCoverShoe:82.3, voteViaB:81.1, classBShare:91.6, voteTable:84.4, classATable:11.3, classBTable:93.6,
  teslaHolds:18.99                           // Tesla’s Class A shares, May 1 2026
};

/* Stock-based pay. FY: 424B4 cash flow statement (SBC) and income statement (revenue). 9M: 10-Q Q3 note 14 and the Q3 release */
const OWN_SBC = {
  labels:['FY2023','FY2024','FY2025','9M 2025','9M 2026'],
  sbc:[679, 784, 1947, 1044, 3833],
  rev:[10387, 14015, 18674, 13714, 27083],
  acq9M26:1217,          // 9M 2026 SBC tied to the Cursor and Mesh Optical acquisitions: $6M cost of revenue + $1,022M R&D + $189M SG&A
  q3:2363, cursorUnvested:23400, perfExcluded:1333
};

/* Mr. Musk’s performance awards — 424B4 "2026 Compensation Developments" and note 15 */
const OWN_AWARDS = [
  ['SpaceX CEO Award', 'Jan 13 2026', '1,000M restricted Class B shares, 15 equal tranches',
   'Market value from $500B to $7.5T in $500B steps <b>and</b> a permanent human colony on Mars with at least one million inhabitants', '$90.40–$95.92'],
  ['AI CEO Award', 'Mar 23 2026 (replaced the Nov 2025 xAI award)', '302.1M restricted Class B shares, 12 equal tranches',
   'Market value from $1.065T to $6.565T in $500B steps <b>and</b> non-Earth-based data centers delivering 100 terawatts of compute per year', '$91.47–$95.92']
];

/* Share count. 424B4 (as adjusted), 10-Q Q2 cover (Jul 28 2026), 10-Q Q3 cover (Oct 15 2026) */
const OWN_SHARES = [
  ['IPO as adj. · Jun 2026', 7380.2, 5695.7],
  ['Jul 28 2026 · 10-Q Q2', 7696.3, 5485.5],
  ['Oct 15 2026 · 10-Q Q3', 8246.5, 5334.5]
];

/* Lock-up releases — 424B4 "Shares Eligible for Future Sale". Amounts are Class A shares, "up to". */
const OWN_LOCK = [
  ['2nd trading day after the first earnings release (2Q26)', 'Up to 911.5M (excludes affiliates)', 'Done'],
  ['Same date, only if the stock closed ≥30% above $135 on 5 of the 10 trading days to that release', 'Up to 455.8M more (the “Additional Release Shares”)', 'If triggered'],
  ['Aug 20 2026 (day 70)', 'Up to 319.0M (7% of the 180-day pool; excludes affiliates)', 'Done'],
  ['Sep 9 2026 (day 90)', 'Up to 319.0M (7%; excludes affiliates)', 'Done'],
  ['Sep 10 2026 (day 91)', 'Up to 59.1M (affiliates)', 'Done'],
  ['Sep 24, Oct 9 and Oct 24 2026 (days 105, 120, 135)', 'Up to 328.4M each (7% each)', 'Done'],
  ['2nd trading day after the 3Q26 release (Oct 20 2026)', 'Up to 1.3B (28% of the 180-day pool)', 'Done'],
  ['Dec 8 2026 (day 180)', 'Up to 328.4M, or up to 797.6M if the Additional Release Shares were not released', 'Next'],
  ['2nd trading day after the 4Q26 release', 'Up to 351.9M (20% of the extended pool, other than Mr. Musk)', 'Ahead'],
  ['Mar 18 2027 (day 280)', 'Up to 176.0M (10% of the extended pool)', 'Ahead'],
  ['2nd trading day after the 1Q27 release', 'Up to 351.9M (20%)', 'Ahead'],
  ['May 17 2027 (day 340)', 'Up to 176.0M (10%)', 'Ahead'],
  ['Jun 12 2027 (day 366)', 'Up to 351.9M (20%) <b>plus all of Mr. Musk’s shares, ~6.4B</b> (incl. Class B convertible to A and 350M under options)', 'Ahead'],
  ['2nd trading day after the 2Q27 release', 'Up to 351.9M (the rest of the extended pool)', 'Ahead']
];

registerView({ id:'own',
  html: `
  <div class="ov-kpis mx-kpis" id="own-tiles"></div>

  ${sec({ t:'Leadership', s:'Three executive officers and eight directors; the founder chairs the board and runs the company',
    b:`<div class="tw" id="own-lead"></div>
      <ul class="pl" style="margin-top:12px">
        <li><strong>Board seats:</strong> Class B shareholders alone elect 51% of the board (the five Class B directors); Class A and B together elect the rest. Mr. Musk can only be removed as director, CEO or Chairman by a majority of the Class B vote.</li>
        <li><strong>Independent</strong> (board determination): Ehrenpreis, Glein, Harrison, Jurvetson and Nosek. Audit committee: Glein (chair, financial expert) and Jurvetson; a third member to be named within one year of listing.</li>
        <li><strong>Other links:</strong> Ehrenpreis sits on Tesla’s board; Harrison is a Google executive (Google is a pre-IPO investor); Gracias runs Valor, the sale-leaseback counterparty.</li>
        <li><strong>Disclosed proceedings involving the CEO:</strong> the 2018 SEC settlement over the Tesla “take private” posts, and an Apr 3 2026 partial judgment against Mr. Musk personally (Pampena v. Musk, Twitter shares), which he is challenging.</li>
      </ul>`,
    n:'424B4 (Jun 11 2026), “Management”: names, ages and positions as of May 1 2026, biographies, board composition, director independence, board committees and “Additional Information”.' })}

  ${sec({ t:'Control', s:'Two voting classes; the founder holds about 46% of the shares and about 82% of the vote',
    b:`<div class="cols2"><div id="own-vc"></div>
      <div><div class="pt">Share classes after the IPO</div><div class="tw" id="own-cls"></div>
        <div class="pt" style="margin-top:14px">Controlled company: what it exempts</div>
        <ul class="pl">
          <li>A board with a <strong>majority of independent directors</strong>.</li>
          <li>A <strong>nominating committee</strong> made up entirely of independent directors.</li>
          <li>A <strong>compensation committee</strong> made up entirely of independent directors.</li>
          <li><strong>Annual evaluations</strong> of those committees. SpaceX says it intends to use certain of these exemptions: its compensation and nominating committee will not be fully independent.</li>
        </ul></div></div>`,
    n:'424B4 cover (82.4% of the vote, 82.3% with the over-allotment; 81.1% via Class B), “Controlled Company Exemption” (91.6% of Class B), the security-ownership table (beneficial, after the offering) and “Description of Capital Stock” (votes per share, conversion, Class B class votes; 7,380.2M A + 5,695.7M B as adjusted). Economic stake: our arithmetic on those counts.' })}

  ${sec({ t:'Related parties and the Tesla question', s:'Business with companies tied to the CEO and directors, and the special committees on a possible combination',
    b:`<div class="tw" id="own-rp"></div>
      <div class="pt" style="margin-top:18px">A possible combination with Tesla</div>
      <div class="cols2">
        <div class="ins"><strong>10-Q Q3 2026, verbatim:</strong> “As announced on our earnings call on October 20, 2026, our board of directors has formed a special committee to evaluate a potential combination between SpaceX and Tesla, Inc. ("Tesla"). The board of directors of Tesla has also formed a special committee. No determination by our special committee has been made regarding any potential combination, and any potential combination would be subject to further approval by our special committee, our board of directors and our controlling shareholder. There can be no assurance that any agreement will be reached or that any transaction will be consummated, and the special committee may determine not to proceed with recommending any transaction it does not believe to be in the best interests of our shareholders.”</div>
        <div class="ins a"><strong>Elon Musk, Q3 call (Oct 20 2026), verbatim:</strong> “Both SpaceX and Tesla have formed special committees to discuss this idea, at the request of shareholders. These special committees consist of independent directors. Because I am a conflicted party, I cannot actually be in the discussions of the special committees. […] I can just say that at this point that the special committees have not reached agreement on the terms of any transaction. Obviously, there is no guarantee that they will.” On Tesla’s side: “we will need a 50% vote of all shares, not just those who vote, but of all shareholders.”</div>
      </div>
      <ul class="pl" style="margin-top:12px">
        <li><strong>Press (FT via Reuters, Nov 24 2026):</strong> SpaceX’s negotiating directors are reported to be Roelof Botha and Randy Glein; Morgan Stanley and Goldman Sachs are reported to be advising SpaceX; the deal is reported as all-stock; no terms are agreed. Mr. Botha is not among the directors listed in the 424B4, and we have not seen his appointment in a filing.</li>
        <li><strong>Market:</strong> the stock fell 5.65% to $125.81 on Nov 24 2026 on the reports.</li>
        <li><strong>Already disclosed links:</strong> Tesla held ${num(OWN_CTRL.teslaHolds,2)}M SpaceX Class A shares (May 1 2026, &lt;1%); Mr. Musk owned ~20% of Tesla (Nov 10 2025). The charter gives Class B a separate vote on certain combinations, mergers or sales.</li>
      </ul>`,
    n:'10-Q Q3 2026 (MD&A “Evaluation of Potential Combination with Tesla, Inc.”; note 17, related-party transactions); Q3 2026 earnings call transcript (Oct 20 2026); 424B4 “Certain Relationships and Related Person Transactions” and “Description of Capital Stock”. Press items are reports, not company disclosures.' })}

  ${sec({ t:'Dilution and related parties', s:'Measured, not asserted',
    b:`<div class="cols2"><div id="own-s"></div>
      <ul class="pl">
        <li><strong>Average basic shares</strong> rose from ${num(IS9M.sharesAvg[0])}M to ${num(IS9M.sharesAvg[1])}M (+150%) in a year.</li>
        <li><strong>Stock-based pay</strong> was ${usd(IS9M.sbc[1])} in 9M, <strong>14% of revenue</strong> (incl. acquisitions; Cursor adds $23.4B of unvested awards).</li>
        <li><strong>${usd(BS.debtRelated)} of ${usd(BS.debt)} debt</strong> is owed to related parties; ${usd(BS.interestRelated9M)} of ${usd(BS.interest9M)} interest went to them.</li>
        <li><strong>Lock-ups:</strong> ~1.3B shares (~18% of Class A) freed after Q3; Musk's ~6.4B Class A shares free on <strong>Jun 12 2027</strong>.</li>
      </ul></div>`,
    n:'10-Q Q3 2026 (share count, SBC, related-party debt and interest); lock-up dates from UBS and the prospectus.' })}

  ${sec({ t:'Stock-based pay', s:'Up sharply in 2026, mostly from the acquisitions; the CEO awards are not yet expensed',
    ctl:`<div class="ctls">${seg('own-sv','Show',[['d','$ millions'],['p','% of revenue']],'d')}</div>`,
    b:`<div class="cols2"><div id="own-sbc"></div>
      <ul class="pl">
        <li><strong>9M 2026:</strong> ${usd(OWN_SBC.sbc[4])}, of which ${usd(OWN_SBC.acq9M26)} tied to the Cursor and Mesh Optical acquisitions; ${usd(OWN_SBC.q3)} in Q3 alone.</li>
        <li><strong>Cursor:</strong> equity awards worth <strong>$23.4B</strong> attributable to post-acquisition service, expensed over time (subject to forfeitures); 65M options, 28M RSUs and 96M RSAs were granted for the acquisitions, over a weighted 2.8 years.</li>
        <li><strong>Executives (FY2025):</strong> Mr. Musk’s salary $54,080, no equity grant; Ms. Shotwell $85.8M total (mostly options, incl. a 3.5M-option special grant); Mr. Johnsen $9.8M. No cash bonus plan.</li>
        <li><strong>CFO award:</strong> 4M performance options; 371,125 vest for each $10B of adjusted EBITDA earned in 2025–2029 (none earned on 2025).</li>
      </ul></div>
      <div class="pt" style="margin-top:18px">Mr. Musk’s performance awards (restricted Class B shares he already votes)</div>
      <div class="tw" id="own-aw"></div>
      <div class="snote" id="own-aw-n" style="margin-top:10px"></div>`,
    n:'424B4: cash flow statement (SBC FY2023–25), income statement (revenue), Executive Compensation (2025 Summary Compensation Table, 2026 Compensation Developments) and note 15 (CEO awards, grant-date fair values, not expensed while the performance conditions are improbable). 10-Q Q3 2026 note 14 (9M SBC, acquisition awards) and EPS note (1,333M performance awards excluded); Q3 2026 release ($23.4B Cursor awards).' })}

  ${sec({ t:'Lock-ups and the share count', s:'Shares outstanding are up 3.9% since the IPO; the largest unlock, the founder’s, is Jun 12 2027',
    b:`<div class="cols2"><div id="own-sh"></div><div class="tw" id="own-lk"></div></div>`,
    n:'424B4 “Description of Capital Stock” (as adjusted after the offering), “Shares Eligible for Future Sale” and “Lock-Up and Market Standoff Agreements” (7.8B shares, ~60% of the total, locked for over a year incl. 100% of Mr. Musk’s; Goldman Sachs may release early, but not Mr. Musk’s shares); 10-Q Q2 2026 cover (Jul 28 2026); 10-Q Q3 2026 cover (Oct 15 2026). Status column: our reading of dates against today (Nov 25 2026); whether the conditional 455.8M release was triggered is not stated in our sources.' })}
  `,
  init(){
    const K = OWN_CTRL, totSh = K.shA + K.shB, muskOut = K.muskA + K.muskB - K.muskOpt;
    const econ = muskOut / totSh, econVested = (muskOut - K.muskRestricted) / totSh;
    const votes = K.muskA + (K.muskB - K.muskOpt) * 10, totVotes = K.shA + K.shB * 10;
    const sh = OWN_SHARES.map(r => r[1] + r[2]);
    const sbcPct = OWN_SBC.sbc.map((v,i) => v / OWN_SBC.rev[i] * 100);
    /* text cells wrap and sit left (the shared td style is nowrap, right-aligned) */
    const W = (s, w) => '<div style="white-space:normal;text-align:left;min-width:' + (w || 120) + 'px">' + s + '</div>';

    $('#own-tiles').innerHTML =
      tile('Musk · voting power', num(K.voteCover,1) + '%', 'After the IPO (424B4); ' + num(K.voteViaB,1) + '% via Class B') +
      tile('Musk · share of shares', num(econ*100,1) + '%', 'Our arithmetic; ' + num(econVested*100,1) + '% excl. unvested award shares') +
      tile('Stock-based pay · 9M26', usd(OWN_SBC.sbc[4]), num(sbcPct[4],0) + '% of revenue · 9M25: ' + num(sbcPct[3],0) + '%') +
      tile('Shares outstanding', num(sh[2],0) + 'M', 'Oct 15 2026 · +' + num((sh[2]/sh[0]-1)*100,1) + '% vs IPO as adjusted');

    $('#own-lead').innerHTML = table(['Name','Role','Since','Board seat','Independent','Background'],
      OWN_BOARD.map(r => [W('<b>' + r[0] + '</b> <span style="color:var(--mu)">' + r[1] + '</span>', 110), W(r[2], 170), W(r[3], 110), W(r[4], 90),
        r[5] == null ? '—' : r[5] ? '<span class="tag ok">Yes</span>' : '<span class="tag n">No</span>', W(r[6], 240)]));

    chartBlock($('#own-vc'), { labels:['Share of shares outstanding','Share of votes','Share of Class B'], horizontal:true, unit:'%', fmt:v => num(v,1) + '%', rowHead:'Measure', height:'s',
      series:[ { key:'m', label:'Elon Musk, after the IPO', color:C.steel, data:[econ*100, K.voteCover, K.classBShare] } ],
      extra: c => { c.options.scales.x.max = 100; c.options.scales.x.min = 0; },
      tableNote:'Shares: ' + num(muskOut,1) + 'M of ' + num(totSh,1) + 'M (Class A ' + num(K.muskA,1) + 'M + Class B ' + num(K.muskB - K.muskOpt,1) + 'M outstanding, incl. ' + num(K.muskRestricted,1) + 'M unvested award shares he votes; excl. ' + num(K.muskOpt,0) + 'M under options). Votes: our recount at 1 and 10 votes per share gives ' + num(votes/totVotes*100,1) + '%, matching the 424B4’s 82.4%. The ownership table shows ' + num(K.voteTable,1) + '% because SEC rules count the options as exercised. No update to these figures in the 10-Qs.' });

    $('#own-cls').innerHTML = table(['Class','Votes / share','Outstanding (as adj.)','Key terms'], [
      ['<b>Class A</b>', '1', num(K.shA,1) + 'M', 'Listed (SPCX). Mr. Musk: ' + num(K.muskA,1) + 'M (' + num(K.classATable,1) + '%)'],
      ['<b>Class B</b>', '10', num(K.shB,1) + 'M', 'Elects 51% of the board as a class; class vote on changes to its rights and on certain mergers or sales; converts 1:1 into A, automatically on sale. Mr. Musk: ' + num(K.classBShare,1) + '%'],
      ['Class C', '0', '—', 'Reclassified into Class A at the IPO']].map(r => [r[0], r[1], r[2], W(r[3], 200)]));

    $('#own-rp').innerHTML = table(['Counterparty','Link','What','Amounts'], [
      ['<b>Valor</b>', 'Director A. Gracias is founder, CEO and CIO', 'GPU and computing equipment sold and leased back (failed sale-leaseback, booked as debt)', 'Debt $' + num(BS.debtRelated/1000,1) + 'B at Sep 30 2026 ($2,181M current + $10,716M non-current); interest $864M in 9M26; three leases with $20.2B of aggregate payments (424B4)'],
      ['<b>xAI / X</b>', 'Mr. Musk was stockholder, director and officer', 'Acquired by SpaceX on Feb 2 2026 (xAI includes X)', 'Pre-merger agreements still running are reported as related-party'],
      ['<b>Tesla</b>', 'Mr. Musk is CEO (~20% holder, Nov 2025)', 'Megapack batteries, Cybertrucks, aircraft use, X advertising', 'Megapacks $480M in 9M26; xAI bought $506M of goods and services in 2025'],
      ['<b>The Boring Company</b>', 'Mr. Musk has a controlling vote', 'Equity stake at fair value; office lease; tunnels in Bastrop', 'Unrealized gain $561M in Q3 2026 (in other income)'],
      ['<b>Musk-owned firms</b>', 'Owned by Mr. Musk', 'Personal security services; xAI property lease (Musk Industries)', 'Security $4M in 2025; lease $2M in 2025']].map(r => [W(r[0], 100), W(r[1], 150), W(r[2], 190), W(r[3], 230)]));

    chartBlock($('#own-s'), { labels:['9M 2025','9M 2026'], unit:'M shares', fmt:v => num(v), rowHead:'Period', height:'s',
      series:[ { key:'sh', label:'Average basic shares', color:C.steel, data:IS9M.sharesAvg } ] });

    let sblk = null;
    const scfg = v => v === 'd'
      ? { unit:'$M', fmt:x => usd(x), series:[ { key:'s', label:'Stock-based compensation', color:C.steel, data:OWN_SBC.sbc } ],
          tableNote:'9M 2026 includes ' + usd(OWN_SBC.acq9M26) + ' tied to the acquisitions. FY figures from the 424B4 cash flow statement.' }
      : { unit:'%', fmt:x => num(x,1) + '%', series:[ { key:'p', label:'Stock-based pay ÷ revenue', color:C.sky, data:sbcPct } ],
          tableNote:'Revenue: FY ' + OWN_SBC.rev.slice(0,3).map(x => usd(x)).join(' / ') + '; 9M25 ' + usd(OWN_SBC.rev[3]) + '; 9M26 ' + usd(OWN_SBC.rev[4]) + '.' };
    sblk = chartBlock($('#own-sbc'), { labels:OWN_SBC.labels, rowHead:'Period', ...scfg('d') });
    pills('#own-sv', v => sblk.set({ tableNote:'', ...scfg(v) }));

    $('#own-aw').innerHTML = table(['Award','Granted','Size','Vests only if (both)','Grant-date value / share'], OWN_AWARDS.map(r => [W('<b>' + r[0] + '</b>', 90), W(r[1], 110), W(r[2], 140), W(r[3], 260), r[4]]));
    const mcap = sh[2] * PRICE.px / 1e6;   // $T, Oct 15 share count × last close
    $('#own-aw-n').innerHTML = 'Both awards need a market-value milestone <b>and</b> an operating milestone for any tranche to vest, and Mr. Musk must still be employed. As of Mar 31 2026 both operating milestones were judged improbable, so <b>no expense has been recognised</b> for either award; the Q3 10-Q still excludes ' + num(OWN_SBC.perfExcluded) + 'M performance-conditioned awards from diluted EPS. For scale (our arithmetic): ' + num(sh[2],0) + 'M shares × $' + PRICE.px + ' (' + PRICE.date + ') ≈ $' + num(mcap,2) + 'T; the awards’ own measurement rules are in the award agreements.';

    chartBlock($('#own-sh'), { labels:OWN_SHARES.map(r => r[0]), unit:'M shares', fmt:v => num(v,1), rowHead:'Date', stacked:true, total:true,
      series:[ { key:'a', label:'Class A', color:C.steel, data:OWN_SHARES.map(r => r[1]) },
               { key:'b', label:'Class B', color:C.sky, data:OWN_SHARES.map(r => r[2]) } ],
      tableNote:'Total ' + num(sh[0],1) + 'M → ' + num(sh[1],1) + 'M → ' + num(sh[2],1) + 'M. Class B falls as holders convert to A (automatic on sale).' });

    const st = s => '<span class="tag ' + (s === 'Next' ? 'wait' : s === 'Done' ? 'ok' : 'n') + '">' + s + '</span>';
    $('#own-lk').innerHTML = table(['When','Class A shares released','Status'], OWN_LOCK.map(r => [W(r[0], 160), W(r[1], 170), st(r[2])]));
  }
});

/* ───── Valuation ▸ Historic Multiple (VA-HIST) — mounted under Deep Dive ▸ Valuation ─────
   Price: daily closes since the IPO, LIVE from Massive (api.fetchPriceHistory → get-market-history). Nothing seeded.
   Shares: 10-Q cover counts (Class A + B), stepped — 13,181.8M as of Jul 28 2026 (used from the IPO until Oct 14) and
   13,581.1M as of Oct 15 2026. Net debt: balance sheets, stepped — Jun 30 2026 −$60.5B (cash $93.5B + securities $6.5B
   − debt and finance leases $39.5B; used from the IPO), Sep 30 2026 −$51.0B (liquidity $89.9B − debt $38.8B). The Saturn
   GPU lease (Nov 2026) is off balance sheet and not in EV.
   Denominators: Bloomberg consensus (one snapshot, Nov 25 2026) from js/results-data/spcx.js — so the line moves with the
   PRICE only; it is not a record of how the multiple looked at the time, when the Street's numbers were far lower. */
const VH_SH = [['2026-06-12', 13181.8], ['2026-10-15', 13581.1]];
const VH_ND = [['2026-06-12', -60497], ['2026-10-01', -51011]];
const vhStep = (tbl, d) => { let v = tbl[0][1]; tbl.forEach(([k, x]) => { if(d >= k) v = x; }); return v; };
const VH_IPO = 135;
const vhCons = (key, yr) => { const m = spcxResults.views.y.metrics[key]; const i = m.periods.indexOf(yr); return i < 0 ? null : (m.cons[i] != null ? m.cons[i] : m.act[i]); };

registerView({ id:'vahist',
  html: `
  <div class="srow" id="vahist-tiles"></div>

  ${sec({ t:'Price and multiples since the IPO', s:'Daily close, live. Multiples divide each day\'s price by today\'s consensus for the year you pick',
    ctl:`<div class="ctls">${seg('vahist-m','Show',[['px','Price'],['pe','P/E'],['ev','EV/EBITDA'],['evs','EV/Sales']],'px')}${seg('vahist-y','Year',[['2027','2027E'],['2028','2028E']],'2027')}</div>`,
    b:`<div id="vahist-c"><div class="snote" style="margin:0">Loading daily prices (Massive)…</div></div>`,
    n:'Price: Massive daily closes (get-market-history). Shares: 10-Q cover counts (13,181.8M at Jul 28 2026; 13,581.1M at Oct 15 2026). Net debt: Jun 30 and Sep 30 2026 balance sheets (net cash $60.5B and $51.0B). EV excludes the off-balance Saturn GPU lease. Denominators: Bloomberg consensus, Nov 25 2026.' })}

  ${sec({ t:'How to read it', s:'Five months of history and one consensus snapshot — what this chart can and cannot say',
    b:`<ul class="pl">
      <li><strong>The line moves with the price only.</strong> Every day is divided by today's consensus, so the multiple "at IPO" here is not what investors paid at the time: in July the Street expected far less — J.P. Morgan's own 2027 revenue estimate went from $75B (Jul 7) to $254B (Oct 21).</li>
      <li><strong>On today's numbers the stock has de-rated twice over:</strong> the price is below the IPO while 2027 consensus earnings are several times higher than in July. A historic multiple series needs dated consensus snapshots; this is the first one on file.</li>
      <li><strong>2026 is not a usable base</strong> (three-quarters reported, with the compute contracts only from 2Q26), which is why the picker starts at 2027.</li>
    </ul>`,
    n:'J.P. Morgan initiation (Jul 7 2026) and update (Oct 21 2026) for the estimate change; Bloomberg consensus Nov 25 2026.' })}
  `,
  init(){
    let mk = 'px', yr = '2027', rows = null, blk = null;
    const calc = () => rows.map(r => {
      const sh = vhStep(VH_SH, r.d), nd = vhStep(VH_ND, r.d), mc = r.c * sh, ev = mc + nd;   // $M
      const eps = vhCons('eps', yr), eb = vhCons('ebitda', yr), rev = vhCons('rev', yr);
      return { d:r.d, px:r.c, pe: eps > 0 ? r.c / eps : null, ev: eb > 0 ? ev / eb : null, evs: rev > 0 ? ev / rev : null, mc };
    });
    const cfg = () => {
      const s = calc(), lab = { px:'Share price', pe:'P/E · ' + yr + 'E', ev:'EV/EBITDA · ' + yr + 'E', evs:'EV/Sales · ' + yr + 'E' }[mk];
      const isPx = mk === 'px';
      return { labels:s.map(x => x.d.slice(5).replace('-', '/')), unit: isPx ? '$' : '×', fmt: isPx ? (v => '$' + num(v,2)) : (v => num(v,1) + '×'), rowHead:'Date (2026)', type:'line', stacked:false, pointRadius:0,
        series:[ { key:'v', label:lab, color:C.si, type:'line', data:s.map(x => x[mk]) },
                 ...(isPx ? [{ key:'ipo', label:'IPO price $135', color:C.grey, type:'line', dash:true, data:s.map(() => VH_IPO) }] : []) ],
        extra: c => { c.options.scales.x.ticks = { autoSkip:true, maxTicksLimit:10, maxRotation:0 }; },
        tableNote: isPx ? '' : 'Denominator: Bloomberg consensus ' + yr + ' (' + { pe:'diluted EPS $' + num(vhCons('eps', yr),2), ev:'adjusted EBITDA ' + usd(vhCons('ebitda', yr)), evs:'revenue ' + usd(vhCons('rev', yr)) }[mk] + '), Nov 25 2026.' };
    };
    pills('#vahist-m', v => { mk = v; if(blk) blk.set({ tableNote:'', ...cfg() }); });
    pills('#vahist-y', v => { yr = v; if(blk) blk.set({ tableNote:'', ...cfg() }); });
    const today = new Date().toISOString().slice(0,10);
    import('../api.js').then(m => m.fetchPriceHistory('SPCX', '2026-06-12', today)).then(res => {
      if(!res || !res.success || !res.data || !res.data.length) throw new Error(res && res.error || 'no data');
      rows = res.data.map(x => ({ d:new Date(x.t).toISOString().slice(0,10), c:x.c })).filter(x => x.d >= '2026-06-12');
      $('#vahist-c').innerHTML = '';
      blk = chartBlock($('#vahist-c'), cfg());
      const s = calc(), last = s[s.length - 1], hi = s.reduce((a, b) => b.px > a.px ? b : a, s[0]);
      const s28 = (() => { const y0 = yr; yr = '2028'; const v = calc()[s.length - 1]; yr = y0; return v; })();
      $('#vahist-tiles').innerHTML =
        tile('Close · ' + last.d, '$' + num(last.px,2), (last.px >= VH_IPO ? '+' : '−') + num(Math.abs(last.px / VH_IPO - 1) * 100,0) + '% vs the $135 IPO') +
        tile('High since IPO', '$' + num(hi.px,2), hi.d + ' · now ' + num((last.px / hi.px - 1) * 100,0) + '%') +
        tile('P/E on consensus', num(last.pe,1) + '× 2027E', num(s28.pe,1) + '× 2028E') +
        tile('EV/EBITDA on consensus', num(last.ev,1) + '× 2027E', num(s28.ev,1) + '× 2028E · EV ' + usd(last.mc + vhStep(VH_ND, last.d), 0));
    }).catch(e => {
      $('#vahist-c').innerHTML = '<div class="snote" style="margin:0">⚑ Live data pending — daily prices from Massive (get-market-history) did not load' + (e && e.message ? ' (' + e.message + ')' : '') + '. Sign in to the portal and reload.</div>';
    });
  }
});

/* ═════════════ PORTAL EXPORTS ═════════════
   Order and labels of the Miscellaneous sub-tabs (MISC-<key> in docs/profiles/SPCX.md). */
export const SPCX_MISC_TABS = [
  { k:'fin',  l:'Financial Model' },
  { k:'cash', l:'Funding' },
  { k:'val',  l:'Scenario Valuation' },
  { k:'si',   l:'AI & Compute' },
  { k:'ship', l:'Starship & Launch' },
  { k:'lch',  l:'Launch & Mass to Orbit' },
  { k:'conn', l:'Starlink' },
  { k:'orb',  l:'Orbital Compute' },
  { k:'def',  l:'Defense' },
  { k:'comp', l:'Competitive Position' },
  { k:'risk', l:'Risks' },
  { k:'tgt',  l:'Stated Targets' },
  { k:'src',  l:'Sources & Open Questions' }
];
export function spcxMiscHtml(k){ const v = VIEWS[k]; return v ? '<div class="spx" id="spx-' + k + '">' + v.html + '</div>' : ''; }
/* Build one sub-tab the first time it becomes visible (Chart.js needs a laid-out canvas). */
export function spcxMiscBuild(root, k){
  R = root; const v = VIEWS[k]; if(!v || v.built) return; v.built = true;
  try { v.init && v.init(); } catch(e){ console.error('[spcx misc ' + k + ']', e); }
}
/* Called once per Deep Dive mount: fresh DOM, so every view rebuilds and old model listeners go. The live quote
   (spcx.js → api.liveQuote) sets the price the valuation reads and re-runs the model. */
export function spcxMiscWire(root, onPrice){
  R = root; MODEL.clear(); Object.values(VIEWS).forEach(v => { v.built = false; });
  if(onPrice) onPrice(q => {
    if(!q || !q.price) return;
    PRICE.px = q.price; PRICE.date = new Date().toLocaleDateString('en-US', { month:'short', day:'numeric', year:'numeric' });
    if(q.marketCap) PRICE.sharesOut = q.marketCap / q.price / 1e6;
    MODEL.set('f', {});
  });
}
