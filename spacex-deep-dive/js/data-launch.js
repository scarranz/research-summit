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
