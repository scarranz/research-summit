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
    css:`#v-lch #lch-p table{table-layout:fixed;width:100%} #v-lch #lch-p th,#v-lch #lch-p td{white-space:normal;text-align:left;vertical-align:top;line-height:1.45}
      #v-lch #lch-p th:nth-child(2),#v-lch #lch-p td:nth-child(2),#v-lch #lch-p th:nth-child(3),#v-lch #lch-p td:nth-child(3){text-align:right;width:84px}
      #v-lch #lch-p th:nth-child(1),#v-lch #lch-p td:nth-child(1){width:96px} #v-lch #lch-p td:nth-child(6){width:30%}
      #v-lch .tbl td:first-child,#v-lch .tbl th:first-child{position:sticky;left:0;background:#fff;z-index:1;white-space:nowrap}`,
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
