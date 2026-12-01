# SPCX — bitácora de construcción del perfil

> Reglas: `docs/PROFILE_PLAYBOOK.md` §3. Estados: ⬜ pendiente · 📝 propuesta · 🔨 en construcción · 👀 en revisión ·
> 🔁 cambios pedidos · ✅ aprobada · ⏭️ omitida · ⛔ bloqueada.

| Campo | Valor |
|---|---|
| Empresa | Space Exploration Technologies Corp. (NASDAQ: SPCX) |
| Modo | A — empresa nueva, **exprés por bloques** (SAB, 2026-11-25: "velo haciendo por bloques completos para que no te tenga que estar dando autorización todo el tiempo") |
| Rama | `feat/spcx-profile` (worktree `C:\Users\santi\Developer\rs-spcx`, desde origin/main 3d75fab) |
| Analista responsable | SAB |
| Inicio | 2026-11-25 |
| Avance | Bloques 1 (Overview) y 2 (Miscellaneous) construidos 👀 · 0 aprobados |

**Publicación.** 2026-11-25: SAB autorizó subir SpaceX a GitHub ("sí súbelo a github"); rama pusheada, sin PR hasta que SAB lo pida.

## 1. Inventario de datos (F0) — 2026-11-25

| Fuente | ¿Existe? | Detalle | Qué habilita | Qué queda fuera sin ella |
|---|---|---|---|---|
| Fila en `companies` | **por confirmar** | SAB la agrega con Add Company si no está | el perfil abre en el portal | todo (en el portal) |
| Filing anual | 424B4 (prospecto, Jun 12 2026) con FY2023–25 auditado; aún no hay 10-K (el primero será FY2026, ~feb 2027) | 10-Q Q2 2026; release Q3 2026 (Oct 20); 10-Q Q3 2026 | Overview, Results reportado, Top Line | — |
| Año fiscal / moneda | dic · USD | | | |
| Summit DCF | **no** | `search_ticker('SPCX')` sin resultados; existe `DCF SPCX.xlsm` (Oct 21) sin ingesta | — | Estimates (Summit), Target Multiple, Submit History, Sensitivity (⏭️) |
| Consenso BBG | **no en `BBG_CONSENSUS.txt`**; sí export propio `Research\DCF\Technology - SAB\SPCX\SPCX BBG CONSENSUS.xlsx` (Annual + Quarterly, 2023A–2030E, sacado 2026-11-25) | segmentos ≠ total y anual ≠ suma de trimestres (distintos contribuyentes) | consenso en Misc y, luego, en Results | `estMatrix.cons` por el pipeline estándar (hay que mapearlo a mano o agregar SPCX al workbook) |
| J.P. Morgan | 4 notas (Jul 7, Oct 21, FAQs nov, NVDA read-across Nov 18) en Drive `SOURCES` | modelo por segmento 2026–31 | referencia en Misc | — |
| `get-market-history` | desplegada (oct 2026) | | Historic Multiple en vivo | — |
| Massive (`liveQuote`) | por verificar en el portal con sesión | | market cap, peers, precio del modelo de escenarios | "live quote unavailable" / "Live data pending" |
| SPLC | no revisado | | | BL-SPLC |
| Transcripciones | llamadas Q2 y Q3 2026 en Drive (`SPACEX CALLS AND CONFERENCES.txt`) | | Earnings | — |
| Fiscal.ai | probablemente fuera del plan | | tabla de insiders en vivo | |

**Alcance acordado (SAB, 2026-11-25):** valuación solo con consenso + J.P. Morgan como referencia (sin modelo Summit).
Mucho del análisis va a Miscellaneous. Unidades que dependen de Summit → ⏭️ (EV-EST Summit, VA-TM, VA-SUB, VA-SENS).

## 2. Tablero de unidades

| Unidad | Estado | Fecha | Nota |
|---|---|---|---|
| F0 Inventario | 👀 | 2026-11-25 | arriba |
| F0-SM Mapa Summit | ⏭️ | 2026-11-25 | no hay modelo en el MCP |
| F1 Esqueleto | 👀 | 2026-11-25 | `js/overviews/spcx.js` registrado en `index.js`; `.ov-spcx` / `.ov-spcx-dd` en `selectors.css` y `overview.css` |
| OV-1 Key Facts | 👀 | 2026-11-25 | 10 celdas; market cap en vivo |
| OV-2 Lede | 👀 | 2026-11-25 | |
| OV-3 2×2 | 👀 | 2026-11-25 | |
| OV-4 How SpaceX makes money | 👀 | 2026-11-25 | segmento y geografía cuadran a $18,674M (424B4) |
| OV-5 Products & platforms | 👀 | 2026-11-25 | 7 familias |
| OV-6 Peer map | 👀 | 2026-11-25 | 8 nombres: SPCX, AMZN, RKLB, ASTS, IRDM, VSAT, CRWV, NBIS — denominadores de EDGAR (10-K/20-F FY2025; VSAT FY a mar-2026); solo trailing salvo SPCX y AMZN; las burbujas necesitan el precio en vivo (portal con sesión) |
| OV-7 Timeline | 👀 | 2026-11-25 | 10 hitos |
| OV-F Pie | 👀 | 2026-11-25 | |
| MISC-fin Financial Model | 👀 | 2026-11-25 | consenso BBG + 8 supuestos; JPM referencia |
| MISC-cash Funding | 👀 | 2026-11-25 | deuda nueva como plug; intereses vuelven al EPS |
| MISC-val Scenario Valuation | 👀 | 2026-11-25 | P/E, EV/EBITDA, DCF; Bear/Consensus/JPM/Bull; precio en vivo |
| MISC-si AI & Compute | 👀 | 2026-11-25 | |
| MISC-ship Starship & Launch | 👀 | 2026-11-25 | Flight 15 ship catch |
| MISC-conn Starlink | 👀 | 2026-11-25 | candidato a moverse a Top Line ▸ Segments cuando exista TL |
| MISC-orb Orbital Compute | 👀 | 2026-11-25 | |
| MISC-def Defense | 👀 | 2026-11-25 | |
| MISC-comp Competitive Position | 👀 | 2026-11-25 | |
| MISC-risk Risks | 👀 | 2026-11-25 | |
| MISC-tgt Stated Targets | 👀 | 2026-11-25 | 24 metas públicas de Musk/Shotwell/CFO con evidencia y estado; verificadas contra transcripciones (guía `SOURCES/ELON_MEDIA_GUIDE.md`) |
| MISC-src Sources & Open Questions | 👀 | 2026-11-25 | |
| EV-RES-DATA / EV-RES Results | 👀 | 2026-11-25 | `js/results-data/spcx.js`: trimestral 1Q25–4Q28 y anual 2023–2030; reportado (424B4, 10-Q, release Q3; 4Q25 derivado) + consenso Bloomberg (export propio, campo por campo, sin recomponer totales); guía 1Q27 revenue y 4Q26 capex; sin Summit |
| TL-GEN · TL-SEG · TL-OTH · TL-CUS | 👀 | 2026-11-25 | `js/segments-data/spcx.js`: 3 segmentos (Space, Connectivity, SI) con productos, KPIs, puentes (suscriptores × ARPU; MW × revenue por MW); Other: líneas, geografía, productos vs servicios; Customers: Customer A (gobierno, 20.9% 2025) y **Customer B (SI) 34.5% del revenue de 3Q26** (10-Q) |
| EV-EST Estimates | ⏭️ | | sin modelo Summit (solo consenso) |
| EV-SET · EV-POST · EV-NOTES Earnings | ⬜ | | bloque 3/4; Q3 2026 transcript disponible |
| BL-GEN · BL-SEG | 👀 | 2026-11-25 | **rehecho (SAB: "no se siente como el portal")**: `spcx-bl.js` copiado de `tsm-bl.js` (General: márgenes, puente revenue→utilidad operativa en $/bps/forward, puente utilidad operativa→neta, explorador de las 4 líneas de gasto) + Segments copiado de `googl-bl.js` (profit by segment con utilidad operativa o EBITDA; revenue vs profit). Datos: `spcx-bbg.js` (generado del export BBG, misma forma que *-bbg.js) y `spcx-bl-data.js` (líneas de gasto del 424B4/10-Q, citas del MD&A) |
| BL-SPLC Supply Chain | ⬜ | | sin export SPLC de SPCX todavía |
| VA-HIST Historic Multiple | 👀 | 2026-11-25 | vista `vahist`: cierres diarios en vivo (Massive, get-market-history) desde el IPO; P/E, EV/EBITDA y EV/Sales sobre el consenso 2027E/2028E (una sola foto: la línea se mueve solo con el precio, se dice en pantalla); acciones de las portadas de los 10-Q, deuda neta de los balances |
| VA-PEERS Peers | 👀 | 2026-11-25 | mismo mapa y estado que OV-6 + tabla |
| VA-TM · VA-SUB · VA-SENS | ⏭️ | | sin modelo Summit |
| MG-TEAM · MG-OWN · MG-GOV · MG-TRACK | ⬜ | | bloque 4 |
| F-FINAL | ⬜ | | |

## 3. Decisiones

- 2026-11-25 · SAB · Modo exprés por bloques; aprobación por bloque, no por unidad.
- 2026-11-25 · SAB · Valuación solo con consenso Bloomberg + J.P. Morgan como referencia; sin modelo Summit.
- 2026-11-25 · SAB · "Mucho de esto va a ir en Miscellaneous": el modelo y las secciones temáticas del dashboard de Drive
  van como sub-tabs de Misc (MISC-fin … MISC-src).
- 2026-11-25 · Claude (propuesta) · Peers OV-6: SPCX, AMZN, RKLB, ASTS, IRDM, VSAT, CRWV, NBIS. Por defecto
  EV/EBITDA forward; el forward de SPCX es FY2027 porque FY2026 ya está 3/4 reportado. **Pendiente de SAB.**

## 4. Excepciones / desviaciones de la guía (para que SAB las vea)

- **Misc con 11 sub-tabs** (la guía propone 3 típicas). Es el dashboard de SAB portado tal cual por su pedido. El
  modelo vive en un módulo grande (`js/overviews/spcx-misc.js`, generado a partir de los archivos del dashboard de
  Drive) con su propio motor de gráficas (`chartBlock`, que ya cumple §17.2: zoom de dos ejes con doble clic,
  leyenda que oculta serie y la quita de la tabla, tabla bajo la gráfica en desplegable). Estilos en `css/spcx.css`,
  todo bajo `.spx` (no toca otros perfiles).
- **Starlink en Misc** mientras no exista Top Line; al construir TL-SEG se mueve o se enlaza (sin borrar).
- **Datos de sell-side en archivo** (J.P. Morgan y otros) con fuente y fecha en cada pie; el precio es en vivo.

## 5. Bloqueos y preguntas abiertas

- ¿Push a GitHub? (ver ⚠ arriba).
- ¿SPCX ya está en `companies`? Si no, SAB lo agrega con Add Company.
- ¿Agregar SPCX al workbook de consenso (`Consensus_Portal.xlsm`) para que Results/Earnings usen el pipeline estándar?

**Conexiones pendientes:** precio en vivo de SPCX (Massive) — si `liveQuote` no responde, Scenario Valuation muestra
"⚑ Live data pending".

## 6. Historial

- 2026-11-25 · F0 + F1 + Overview (bloque 1) + Miscellaneous (bloque 2) construidos y revisados en
  `harness-spcx.html` (local): 10 celdas de Key Facts, 11 sub-tabs de Misc construyen sin errores de consola ni
  NaN; con un precio de prueba inyectado solo en el navegador, la valuación coincide con el dashboard de Drive
  (Consensus P/E 20× 2028E → $192 hoy). Falta la vista en el portal real con sesión (SAB).
- 2026-11-25 · SAB ("hazlo") · MISC-tgt Stated Targets agregado (también en el dashboard de Drive). Bull = metas de Musk:
  13 GW a fin de 2027, ~$38/W → ~$500B de ARR de salida ("best guess", Baron 6-nov), costo ~60% de la industria
  (TomorrowX 18-nov). Flight 15: nave atrapada, **booster perdido** (NASASpaceFlight, Aviation Week) — corregido en
  Overview, Products y Starship & Launch. Verificación de cifras: 15 de 16 confirmadas en transcripciones/reportes;
  "<$100/kg en 2–3 años" no lleva fecha en la transcripción (se quitó la fecha).
- 2026-11-25 · SAB no podía dar de alta SPCX: Add Company busca solo en la lista S&P 500 y en Fiscal.ai (plan gratuito).
  Arreglo en `js/companies.js`: si no hay resultados y el texto parece ticker, se consulta `lookup-ticker` (Yahoo) y se
  ofrece la empresa. El alta la sigue haciendo el usuario con su sesión (Claude no escribe en la base).
- 2026-11-25 · Vista previa: `harness-spcx.html` ahora replica la ficha del portal (cabecera + Overview/Deep Dive) y se
  sirve en localhost:8000 (rama feat/spcx-profile), con la sesión de SAB → precio y market cap en vivo funcionan.
  Mientras SPCX no esté en `companies`, se revisa ahí; no hay nada que portar.
- 2026-11-25 · Bloque 3 (parte 1): Evolution ▸ Results construido con el motor `results.js` (dataset sin Summit, como DHR).
- 2026-11-25 · Bloque 3 (parte 2): Top Line construido con el motor `segments.js`; utilidad operativa por segmento agregada al dataset de Results.
- 2026-11-25 · SAB: el look de Bottom Line, Historic Multiple y Misc no se sentía del portal (se habían armado con el kit del dashboard). Bottom Line rehecho copiando tsm-bl.js \/ googl-bl.js; css/overview.css: .ov-spcx-dd agregado a los 131 selectores :is(... .ov-tsm-dd ...). Siguen Historic Multiple (copiar googl-histmult.js) y Misc.

- 2026-12-01 · SAB: el SpaceX del menú izquierdo (spacex-deep-dive/, PR #171/#172) se muda al perfil y la pestaña del menú se quita (rama fix/add-company-ticker-lookup, PR #174). Mapa aprobado: Overview → Overview del perfil; Financials, Funding, Valuation y las vistas temáticas + Launch & Mass to Orbit → Misc; Customers → Top Line ▸ Customers; Segment economics → Bottom Line ▸ Segments; Management & ownership → Management ▸ Ownership. **Paso 1 hecho:** `spcx-misc.js` regenerado desde spacex-deep-dive/ con `scripts/spcx/gen_spcx_misc.py` (mismos ajustes del port del 25 nov; CSS de cada vista en css/spcx.css entre marcadores). Misc = 13 sub-tabs (+ Launch); cust/segx/own ya compilados en el archivo, se montan en el paso 2. Revisado en harness: 16 vistas sin errores ni NaN. Cuando se borre spacex-deep-dive/ (paso 4), spcx-misc.js pasa a ser la fuente y el generador queda solo como registro.

- 2026-12-01 · **Paso 2 hecho:** Customers (dashboard) debajo de Top Line ▸ Customers (motor), Segment economics debajo de Bottom Line ▸ Segments, y nueva pestaña Management ▸ Leadership & Ownership con la vista Management & ownership. Nada existente se borró. ⚠ Repetido a resolver en el paso 3: Top Line ▸ Customers muestra la concentración y "What each top customer buys" dos veces (motor + dashboard).

- 2026-12-01 · **Paso 3 (primera pasada):** look del portal en todas las vistas del dashboard a la vez: el generador (§2b) hace que sec/tile/seg/chartBlock/table dibujen .ew-h, .ov-kpi, .mg-pill, chips .rs-leg + .ov-chart-card + "Period detail" (.rs-collap) y .twrap/.rt; estilos en css/spcx.css ("Portal skin"). 16 vistas sin errores. Falta la revisión de SAB sección por sección (lo hecho a mano dentro de cada vista — banners, listas, calculadoras — sigue con el look del dashboard).

- 2026-12-01 · SAB: en Top Line ▸ Customers se quedan ambas partes sin repetir. La parte del dashboard ya no trae lo que el motor muestra (el texto de la Nota 3, "What each top customer buys", la columna "Who" de las clases); conserva la gráfica de concentración por periodo con "who A and B probably are", el ingreso por clase y cómo paga cada una, y los contratos de cómputo (generador §5a).

- 2026-12-01 · **Paso 4 hecho:** se quitó la pestaña SpaceX del menú (index.html, nav.js, auth.js, topbar.css, netlify.toml) y la carpeta spacex-deep-dive/. El generador ahora lee el dashboard desde el Drive de SAB (copia maestra, idéntica a la del repo al borrarla). research/spacex/README.md y CLAUDE.md apuntan al perfil.

### Decisiones SAB — 2026-11-25 (auditoría completa contra la guía)
- **Consenso:** el export único de Bloomberg (SPCX BBG CONSENSUS.xlsx, 25 nov 2026) es la fuente de `cons` (SPCX no está en BBG_CONSENSUS.txt).
- **Trimestres ≠ año:** consenso trimestral solo hasta 4Q27 (cuadra ±5%); 2028 solo anual. Se dice en la nota de cada métrica.
- **EPS:** base GAAP en todo el perfil (real y consenso, vista anual y trimestral).
- **Miscellaneous:** de 12 sub-tabs a 6 (Scenario model · Capex & funding · Capacity → revenue · Competitive position · Starship → orbital compute · Licences & defense). Stated Targets, gobierno y ownership → sección nueva **Management**; los gráficos 9M de Starlink/SI/Space → Top Line ▸ Segments. Nada se borra; todo se reubica.
- **Peer map:** default P/E · Forward (lo que dice la guía).
- 2026-11-25 · Results + Top Line corregidos según la auditoría (§9/§10): consenso trimestral cortado en 4Q27; EPS GAAP; productos concretos; citas verbatim (424B4 Nota 2 — la Nota 19 de segmentos no los describe — y calls Q2/Q3 2026); KPIs en unidades del motor; `customers.buys` (9 filas); `splc:false`; accesiones EDGAR reales; themes-data/spcx.js registrado. Mass to orbit se queda: es KPI de la empresa (424B4 y 10-Q), no de Bloomberg.
- **Pendiente de motor (PR aparte, afecta a todos):** `segments.js` imprime `idx` como "1700.00×" en ejes y como $ en modo crecimiento-en-monto; `results.js` redondea `count` a entero (subs 13.6M → "14"); no hay formato "$M por unidad" (revenue/MW y /launch usan `eps`).
- 2026-11-25 · Bottom Line rehecho desde googl-bl.js (§13 completo: utilidad bruta, Cost structure, SBC & dilution, net walk Reported/Normalized, expense lines formales sin emojis, segment bridge + deep dives). Transcripts Q2/Q3 2026 guardados en docs/calls/SPCX*.md. Dos citas R&D estaban etiquetadas Q3 y eran del call de Q2 — corregido. **Bloomberg trae SI FY2023 op. income +3,973; el 424B4 dice (3,973)** — corregido en spcx-bbg.js y results-data (Space −1 + Conn 469 + SI −3,973 = −3,505). FY2024 diluted shares 9,956M es correcto (conversión de preferentes en un año con utilidad).
