# Fiscal.ai MCP: evaluación del trial (dic 2026)

Objetivo: decidir si vale la pena pagar el MCP de Fiscal.ai después del trial de 7 días que SCBG contrató alrededor del
1 dic 2026 (fin estimado: 7–8 dic; **confirmar con SCBG**). Owner: SAB.

## Conexión

```bash
claude mcp add --transport http --scope user fiscal https://api.fiscal.ai/mcp
```

Después, autorizar con `/mcp` (OAuth). Hay que reiniciar la sesión para que aparezca el server. Herramientas:
`api_docs` y `execute_code`, un sandbox de JS que llama `codemode.<helper>`. Las claves de empresa tienen la forma
`NASDAQ_AMZN`, `NYSE_UBER`. Límites del plan personal: 3,000 llamadas al día y 10,000 a la semana.

**El MCP solo lo usa Claude.** El portal tiene su propia API key de Fiscal en las edge functions, y sigue en el plan
gratuito (5 empresas). Todo dato que se tome del MCP se jala una vez y se congela en un archivo del repo; nunca se
consulta en vivo.

## Qué se probó y qué salió

| Prueba | Resultado |
|---|---|
| Cobertura | ~12,800 empresas. Están todas las nuestras, incluidas TBBB (MXN), SPOT (EUR), MELI, DHR, TPL y SN, con periodos anuales y trimestrales. |
| Reales vs portal (UBER 1Q–3Q26) | **Exactos**: gross bookings y revenue por segmento, Adj. EBITDA 2,963 y Adj. EPS 0.88. Cada número trae el link a la página del press release. |
| KPIs | ASML 39 (unidades por herramienta), KO (precio/mix/volumen por región), SPCX 36, UBER 32. TBBB solo 9 (tiendas, DCs, SSS). |
| Velocidad | NVDA reportó el 17 nov 2026 y ya tiene press release, presentación, audio y el transcript completo con nombre y cargo de cada persona. Cubre lo que esperábamos de Quartr. |
| `company_estimates` | Es el **"agentic consensus" de Fiscal** (armado con IA) mezclado con el guidance de la empresa. **No** es un consenso de brokers. UBER 3Q26 revenue: 14,698 contra 14,654 de BBG. |
| `company_analyst_estimates` (Zacks) | Consenso real, con promedio, mediana, máximo, mínimo y número de analistas. Panel chico: UBER 9–12 analistas, AMZN 14–18. Hay que citarlo: "Data provided by Zacks Investment Research, Inc." |
| **Historia del consenso** | `history: true` devuelve **cada día en que cambió el consenso, 5 años calendario** (UBER: 7,458 cambios desde el 18 ene 2022) para EPS, revenue, EBITDA, EBIT, utilidad antes de impuestos y flujo por acción. Según la documentación, sin la función "analyst_estimates" solo se da el año en curso; el trial nos dio 5 años. **Confirmar que el plan pagado la incluya.** |
| Ratios diarios | Los múltiplos con utilidades pasadas tienen historia diaria (P/E desde 2015). Los **forward no tienen historia**: solo el valor de hoy. |
| P/E forward histórico armado por nosotros | Funciona: precio diario (desde 1997) ÷ el consenso de Zacks vigente cada día; el NTM se pondera por cuánto falta del año. AMZN: 74.7× (jun 2022), 37.3× (jun 2024), 25.3× (jun 2026), 24.0× (1 dic 2026). Sirve para cualquier múltiplo con consenso; el EV sale del balance de Fiscal. |
| 13F | Tiger Global tiene el 3Q26 completo (presentado el 16 nov). **Pershing Square se quedó en el 1Q26**: el 2Q y el 3Q aparecen como "not yet available". Hay huecos según el fondo. |
| Otros | Fund letters con postura de cada tesis (596 sobre ASML), insiders, peers, filings en PDF y precios. |

## Catálogo completo (3 dic 2026)

El MCP tiene **65 funciones**. Todas las de empresa respondieron con AMZN en el trial; ninguna dio error de plan.
13 son de fondos/ETFs y 7 de portafolios del dashboard de Fiscal: no sirven para los perfiles.

| Grupo | Funciones | Qué trae (probado con AMZN) | Uso en un perfil |
|---|---|---|---|
| Identidad | `company_profile`, `company_logo`, `companies_list` | sector GICS, CIK, FIGI, moneda de reporte, fecha del próximo reporte, descripción, link a Fiscal; logo | Key Facts (no trae empleados ni fundación) |
| Estados financieros | `company_financials_standardized` (187 métricas: 53 resultados, 74 balance, 60 flujo), `company_financials_as_reported` | anual desde 2005, trimestral desde 2015; cada número con `auditUrl` a la página del filing; marca reexpresiones | Results (actuals), Bottom Line, Key Facts |
| Segmentos y KPIs | `company_segments_and_kpis` | AMZN 20 series desde 4Q19 (segmentos, líneas de producto, utilidad y capex por segmento, RPO, m²). Otras: SPCX 36, VEEV 19, SPOT 13, TPL 12, TBBB 9, SFM 6 | Top Line, Results |
| Ajustados | `company_adjusted_metrics` | 13 métricas ajustadas (revenue, GP, EBIT, EBITDA, NI, EPS, FCF, capex y márgenes) desde 2021 | Results (base ajustada) |
| Ratios | `company_ratios` (291), `company_daily_ratios` (31 con historia diaria), `ratios_list` | trailing, márgenes, crecimiento, deuda, por empleado; 39 forward (P/E, EV/EBITDA… sobre Zacks) solo el valor de hoy | Peers (referencia), cotejo |
| Mercado | `company_stock_prices` (desde 1997), `company_shares_outstanding` (desde 2005), `company_stock_splits`, `company_dividends` | split 20:1 de 2022; sin dividendos | solo análisis fuera del portal (en el portal el mercado va en vivo con Massive) |
| Consenso Zacks | `company_analyst_estimates` (+ `history`), `company_analyst_ratings` | 7 métricas, historia de 5 años; precio objetivo y rating con número de analistas | Estimates (respaldo), Peers forward |
| Estimados propios | `company_estimates`, `company_earnings_summary` | "agentic consensus" de Fiscal + guidance; resumen de EPS/revenue reportados | no usar como consenso |
| Reportes y llamadas | `company_ir_events`, `company_ir_events_transcript`, `company_ir_events_audio_link`, `events_calendar` | por trimestre: press release, presentación, 10-Q, audio y transcript. **Solo los últimos 3 trimestres** (q3-2024 da "Transcript not found") | Earnings (Setup, Post-Results), Notes |
| Filings | `company_filings`, `filing_pdf`, `filing_page_image` | AMZN 527 y GOOGL 555 documentos desde 2005 (10-K, 10-Q, 8-K, press releases, enmiendas); TSM 1,996 y SPOT 641 (20-F, 6-K, F-1, prospecto). `filing_pdf` trae el **PDF completo**: el 10-K FY2025 de GOOGL bajó entero (99 páginas, 1.27 MB) y su texto se extrae (Nota 15 de segmentos incluida). **No trae** el proxy (DEF 14A); Form 3/4/5 y 13D/G van por `company_ownership_filing_pdf` | textos verbatim y **los datos de las notas** (D&A y costos por segmento, SBC por línea, nota de deuda) |
| Propiedad | `company_insider_holders`, `company_insider_transactions` (326), `company_institutional_holders` (6,290 tenedores), `holder_institutional_holdings`, PDFs de Form 4 / 13F | insiders con cargo y %; 13F por trimestre | Management ▸ Ownership (13F con huecos por fondo) |
| Peers | `company_peers` | lista ordenada con tipo de relación y segmento en el que compite | OV-6 / VA-PEERS (punto de partida) |
| Noticias | `company_news`, `company_news_summary`, `top_news` | últimas 2 semanas y resumen diario | contexto, no fuente de un dato |
| Inversionistas | `company_fund_letters` y 6 más | tesis de fondos con postura y cita (AMZN: 3.5 MB de cartas) | Misc / lectura del analista |
| Políticos | `company_politician_trades` | 1,267 operaciones de congresistas en AMZN | no aplica |

## Rastreo de un perfil completo: GOOGL (3 dic 2026)

Tomé las 44 unidades de `docs/profiles/GOOGL.md` y, para cada una, de dónde salieron sus números y si Fiscal los
trae listos. Cotejos hechos contra los archivos del perfil:
- **backlog** 2Q26 519,500 / 3Q26 567,700;
- **TAC**;
- **depreciación** 1Q19 2,613;
- **acciones diluidas 1Q19** 14,014.74 (ya ajustadas por el split) contra 14,015;
- **segmentos** desde 2019.

Todo coincide.

| Sección ▸ unidad | Cómo se hizo | Camino más eficiente ahora | Qué ahorra |
|---|---|---|---|
| OV-1 Key Facts | 10-K a mano + market cap en vivo (Massive) | Fiscal `company_profile` (CIK, sector, próximo reporte) + 10-K para empleados, sede y fundación; Massive en vivo | poco |
| OV-2/3/5/7 (texto, cuadrante, productos, timeline) | 10-K Item 1, IR | igual (es redacción del analista) | — |
| OV-4 How it makes money | cifras del 10-K | Fiscal segmentos + geografía | captura y cuadre |
| OV-6 / VA-PEERS | denominadores de 10-K y BBG por peer | Fiscal `company_peers` + estandarizado LTM de cada peer (MSFT: revenue 346,445, EPS 19.15 en una llamada); múltiplo en vivo con Massive | un 10-K por peer |
| EV-RES-DATA (actuals) | BBG reportado, cuadrado contra XBRL | Fiscal estandarizado + segmentos (mismo día) | el cuadre contra XBRL |
| EV-RES-DATA (consenso) | `estMatrix` de BBG, 30 snapshots | igual — BBG | — |
| EV-RES-DATA / EV-EST / VA-TM / VA-SUB / VA-SENS (Summit) | MCP de Summit congelado | igual | — |
| TL-SEG KPIs (TAC, clics pagados, CPC, impresiones, backlog) | BBG reportado | Fiscal KPIs (los 5 están) | depender del export |
| TL-OTH líneas y geografía | 10-K Nota 2 | Fiscal segmentos (US, EMEA, APAC, Other Americas) | captura |
| TL-CUS | 10-K verbatim + SPLC | igual (SPLC solo BBG) | — |
| EV-SET | BBG + Summit + notas del CFO | igual; notas del CFO del transcript de Fiscal | buscar el transcript |
| EV-POST | PDFs de IR descargados, cita por cita | Fiscal transcript con hablante y cargo, mismo día; **solo los últimos 3 trimestres**, lo anterior sigue en `docs/calls/` | descarga y reconocimiento de hablantes |
| EV-NOTES | notas a mano de SAB | igual | — |
| BL-GEN-1…5 (márgenes, puente, OI&E, SBC, gastos) | export BBG + líneas del 10-K | historia: Fiscal estandarizado y "as reported" (S&M y G&A por separado, OI&E por componente); forward: BBG; definiciones: texto del 10-K | captura de historia |
| BL-SEG | utilidad por segmento del 10-K + consenso BBG | historia: Fiscal (Services, Cloud, Bets, corporativo); consenso: BBG | captura |
| BL-SPLC | SPLC de BBG | igual | — |
| VA-HIST | script sobre EDGAR XBRL, depreciación leída filing por filing, acciones ×20 antes del split | Fiscal estandarizado trimestral desde 2015, ya ajustado por split; precio en vivo con Massive | el script completo |
| VA-TM (deuda neta) | 10-Q a mano | Fiscal balance | poco |
| MG-TEAM | página de liderazgo + DEF 14A | igual | — |
| MG-OWN | DEF 14A (14 insiders por clase) + >5% | proxy sigue siendo la cita; Fiscal insiders por clase (Brin, Page, Schmidt, Doerr) y 13F para >5% como punto de partida | armar la tabla |
| MG-GOV | 10-K (SBC, recompras, dividendos) + proxy | cifras: Fiscal flujo; gobierno: proxy | poco |
| MG-TRACK | cifras del portal + citas | igual | — |
| MISC-comp | tabla de segmentos de cada competidor, filing por filing | Fiscal segmentos de cada uno (AWS, MSFT Azure/Intelligent Cloud, ORCL OCI y RPO) | un filing por competidor |
| MISC-capex / capacity | real + Summit + guía + backlog | real y backlog: Fiscal; Summit: MCP; guía: transcripts | captura |
| MISC-strategy | transcripts oficiales | Fiscal transcripts (3 últimos trimestres) | descarga |
| MISC-tam | terceros (WPP, Synergy) | igual | — |

**Resultado:** de las 44 unidades, **~22 sacan sus números más rápido con Fiscal**. Son los reales, segmentos, KPIs,
historia de gastos, Historic Multiple, peers, competidores y transcripts. Lo que **no cambia** es Summit (MCP), el
consenso y la cadena de suministro (BBG), la redacción del analista y lo que solo está en el proxy o en terceros.
Lo que más trabajo ahorra: el script de Historic Multiple, el cuadre de actuals y los filings de peers y competidores.

## Limitaciones del P/E forward con Zacks

- La historia empieza en **2022**; Bloomberg tiene más años.
- La base del EPS puede incluir partidas de una sola vez. Ejemplo: AMZN FY2026 12.89 contra FY2027 10.78, porque 2026 lleva ganancias por inversiones. Hay que revisarlo por empresa, como ya se hace con el P/E sin otros ingresos de GOOGL.
- Con un panel chico, el nivel puede diferir del de Bloomberg; la dirección del movimiento sí sirve.

## Zacks contra Bloomberg, UBER (3 dic 2026)

Tomé las 19 fechas del archivo de Bloomberg desde feb 2022. Para cada una, comparé el consenso de Bloomberg con el de
Zacks vigente ese mismo día, en el mismo periodo (trimestre siguiente y los años FY+1 a FY+3).

| Métrica | Pares comparados | Diferencia típica (mediana) | Pares con menos de 2% | Se movieron en la misma dirección |
|---|---|---|---|---|
| Revenue | 76 | **0.4%** | 69 de 76 | 31 de 35 |
| EBITDA | 54 | 1.9% | 30 de 54 | **26 de 42** |
| EPS | 57 | 6.1% | 8 de 57 | 36 de 45 |

- **Revenue:** prácticamente iguales. Para el año siguiente, la diferencia es de 0–1% desde 2023.
- **EBITDA:** el nivel se parece (1–2%), pero **las revisiones no siempre van en el mismo sentido**. Bloomberg usa
  "comparable EBITDA" y Zacks el EBITDA ajustado de cada analista, y su panel es chico (~12). Para leer *cómo cambió el
  consenso*, Bloomberg sigue siendo más confiable.
- **EPS:** **la base es distinta**. El archivo de Bloomberg trae EPS GAAP (`IS_COMP_EPS_GAAP`) y Zacks trae EPS ajustado.
  En 2022–23, cuando UBER estaba cerca de cero y tenía ganancias y pérdidas por inversiones, la diferencia es enorme.
  Desde 2025 convergen (1–4%).
- Panel de Zacks en UBER: mediana de 12 analistas.

**Conclusión:** para revenue, Zacks puede sustituir a Bloomberg, y sirve para las empresas que no están en el archivo
(SOFI, MA, TSM, CART, APP, nombres nuevos). Para EBITDA y EPS sirve de referencia. Un P/E forward con Zacks es un P/E
**ajustado**: no se puede mezclar con la serie GAAP de Bloomberg.

## P/E forward de AMZN con Zacks (3 dic 2026)

AMZN hoy no tiene P/E forward en el portal: el consenso de Bloomberg es GAAP y trae las ganancias por Anthropic. Con
Zacks sí se puede armar:

- **Base:** los pronósticos trimestrales de Zacks vienen sin esas ganancias y coinciden con el EPS sin partidas no
  operativas del portal (3Q26 2.01 contra 1.98; 2Q26 1.83 contra 1.95; 4Q25 1.98 contra 1.87).
- **Trampa:** el año fiscal en curso de Zacks mezcla los trimestres ya reportados, que son GAAP y traen las ganancias.
  Por eso FY2026 (12.89) sale más alto que FY2027 (10.79). → El NTM se arma **sumando los consensos de los 4 trimestres
  no reportados**, no ponderando los años.
- **Split:** antes del 6 jun 2022, los consensos de Zacks vienen sin ajustar por el split 20 a 1; hay que dividirlos entre 20.
- **Resultado** (medianas por año, forward contra trailing): 2023 70.9× contra 119.8×; 2024 38.2× contra 50.1×;
  2025 32.3× contra 37.9×; 2026 27.4× contra 38.4×. Hoy: **25.2× forward** contra 34.5× trailing (NTM EPS $10.22 contra
  LTM $7.47).
- El cuarto trimestre hacia adelante tiene pocos analistas (3–8 en algunos tramos).
- La gráfica se armó fuera del repo, como archivo local (`amzn_fwd_pe_zacks.html`), porque los datos de Zacks tienen
  licencia y el repo es público. Si se lleva al portal, se congela en un archivo de datos con el crédito a Zacks.

## Inventario F0 con Fiscal sobre el perfil más desarrollado: AMZN (3 dic 2026)

Hice como si AMZN fuera nueva: el inventario F0 con Fiscal, y después saqué de Fiscal **cada número reportado que el
perfil tiene congelado** para ver cuántos habría traído listos. Los 686 números vienen de cinco archivos:
- `results-data/amzn.js` (actuals de Results);
- `amzn-bl-data.js` (líneas de gasto, SBC por línea, D&A y capex por segmento);
- `amzn-histmult-data.js` (denominadores de Historic Multiple 1Q19–3Q26).

Se cotejaron con una tolerancia de redondeo ($1M o 0.05%; EPS ±0.006).

**Inventario F0 con Fiscal** (lo mismo que dice `docs/profiles/AMZN.md` §1, sacado en 3 llamadas):
- 10-K FY2025 y 527 filings desde 2005;
- diciembre · USD;
- 20 series de segmentos y KPIs desde 4Q19 (RPO, m², capex por segmento);
- 13 métricas ajustadas;
- transcripts, audio, presentación y press release de 1T–3T26;
- 19 insiders y 6,290 institucionales;
- peers con su segmento;
- Zacks.

Summit, consenso BBG, SPLC y fotos siguen fuera de Fiscal.

**Cotejo, por archivo:**

| Bloque del perfil | Números | Coinciden | Diferencia de definición | Fiscal no lo trae |
|---|---|---|---|---|
| Results: revenue total, AWS, NA, Internacional (trimestral 1Q23–3Q26 y anual 2020–25) | 84 | **84** | — | — |
| Results: 6 líneas de producto, utilidad bruta, operativa, EPS, capex, utilidad por segmento | 195 | **195** | — | — |
| Bottom Line: costo de ventas, fulfillment, tecnología, marketing, G&A, otros, utilidad operativa (1Q23–3Q26) | 105 | **105** | — | — |
| Bottom Line: capex por segmento (2023–25) | 12 | **12** | — | — |
| Historic Multiple: utilidad operativa, EBITDA ajustado (op. + D&A + SBC), caja + inversiones | 93 | **93** | — | — |
| Historic Multiple: acciones diluidas y EPS sin partidas no operativas | 62 | 55 | 7: en 4Q el perfil usó la cifra anual del 10-K; Fiscal da la del trimestre | — |
| Historic Multiple: deuda y deuda neta | 62 | 0 | 62: Fiscal da solo la deuda de largo plazo; el perfil suma la porción circulante (nota de deuda del 10-Q) | — |
| Bottom Line: D&A por segmento (1Q24–3Q26) | 33 | — | — | 33 (nota de segmentos) |
| Bottom Line: SBC por línea de gasto (2018–25) | 40 | — | — | 40 (nota de capital) |
| **Total** | **686** | **544 (79%)** | **69 (10%)** | **73 (11%)** |

**Lectura:**
- Todo lo que está en los estados financieros, segmentos y KPIs **sale exacto**: los 3 scripts que generaron estos
  archivos desde EDGAR XBRL (`build_amzn_bl_data.py`, `build_amzn_hm.py`, `emit_hm.py`) se reemplazan por llamadas a
  Fiscal. Incluido el caso raro: el "otros gastos operativos" de 3Q25 (2,875, la multa de la FTC) cuadra.
- Las diferencias son **de definición, no errores**:
  - **Deuda:** hay que sumar la porción circulante, que Fiscal no separa porque Amazon la mete en "accrued expenses".
  - **Acciones del 4Q:** Fiscal da la cifra del trimestre, que es más correcta que la anual que usó el perfil.
- Lo que Fiscal **no** tiene es lo que vive en las **notas** del 10-K (D&A por segmento, SBC por línea). Eso sigue
  saliendo de XBRL o del filing.
- Lo que no son números reportados no cambia de fuente: Summit, el consenso BBG, SPLC, los textos y las citas.

## El mismo cotejo con GOOGL (3 dic 2026)

Hice el mismo ejercicio que con AMZN. Saqué **976 números reportados** de seis archivos del perfil de GOOGL:
- `results-data/googl.js`;
- `segments-data/googl.js` (KPIs de monetización, backlog, geografía);
- `googl-bl-data.js` (gastos y segmentos);
- `googl-histmult-data.js`.

Se cotejaron **941**, con la misma tolerancia que AMZN. Los otros 35 no se cotejan:
- **deuda neta (30):** se deriva de la deuda y la caja;
- **"Model earnings" (5):** es la definición del modelo Summit.

| Bloque del perfil | Números | Coinciden | Diferencia de definición o reexpresión | Fiscal no lo trae |
|---|---|---|---|---|
| Results: revenue total y por segmento, 7 líneas, bruta, operativa, neta, EPS, capex, TAC (trimestral 1Q23–3Q26 y anual 2021–25) | 280 + 20 | **300** | — | — |
| Results: FCF y utilidad por segmento (Services, Cloud, Bets, Alphabet-level) | 100 | 95 | 5: el 2021 que Alphabet reexpresó (el perfil tiene la cifra original; Fiscal, la reexpresada) | — |
| Results: EBITDA ajustado anual | 5 | 2 | 3 (ver abajo) | — |
| KPIs: clics pagados, CPC, impresiones, CPI (YoY), backlog, geografía | 83 | **75** | — | 8 (2 trimestres de cada KPI de monetización) |
| Bottom Line: revenue, costo de ventas, TAC, otros costos, R&D, S&M, G&A, SBC (2019–25 y 1Q23–3Q26) | 161 | 160 | 1: G&A 2019, el perfil le suma la multa de la Comisión Europea | — |
| Bottom Line: revenue y utilidad de Services y Cloud | 56 | **56** | — | — |
| Bottom Line: compensación y otros costos por segmento | 56 | — | — | 56 (nota de segmentos) |
| Historic Multiple: utilidad operativa, caja | 60 | **60** | — | — |
| Historic Multiple: EBITDA ajustado | 30 | 26 | 4 (ver abajo) | — |
| Historic Multiple: acciones y EPS sin OI&E | 60 | 41 | 19: el perfil deriva las acciones (utilidad ÷ EPS) y usa la anual en 4Q; Fiscal da la del trimestre | — |
| Historic Multiple: deuda | 30 | 13 | 17: el "Short-Term Debt" de Fiscal no es la porción circulante de la nota de deuda | — |
| **Total cotejado** | **941** | **828 (88%)** | **49 (5%)** | **64 (7%)** |

**Lo que encontró el cotejo:**
- **Dos errores de Fiscal.** En 3Q21 y 3Q22 la depreciación trimestral viene con el acumulado de 9 meses (9,873 en
  lugar de ~3,900). Por eso el EBITDA ajustado de esos trimestres sale ~5,000 de más. Lo correcto es el filing:
  **un dato de Fiscal se cuadra antes de congelarlo**, sobre todo en el flujo de efectivo.
- **Diferencias de definición en la depreciación:** el perfil usa "Depreciation and impairment" (2019–1Q23) y Fiscal,
  "Depreciation" sin deterioro. Por eso difieren 4Q22, 1Q23 y el EBITDA anual de 2021–22.
- **Un posible error en el perfil:** el EBITDA ajustado de FY2024 en `results-data/googl.js` es 127,701, que es
  utilidad operativa más depreciación **sin la SBC** (112,390 + 15,311). Con la definición del propio perfil
  (+ SBC 22,785) da 150,486. Viene de los reales del modelo Summit; **está pendiente de revisar con SAB**, no se ha cambiado.
- **Comparación con AMZN:** GOOGL coincide más (88% contra 79%) porque Fiscal trae todos sus KPIs de monetización, el
  backlog y la geografía. Lo que falta vuelve a ser lo de las **notas** (costos por segmento) y la **deuda**.

## Inventario F0 de una empresa sin Bloomberg ni Summit: OSCR (3 dic 2026)

Ejercicio de prueba con Oscar Health. **No es un perfil**: SAB decidió el 9 nov 2026 que OSCR no entra al portal
(`research/oscr/` en la rama `chore/oscr-research`). Sirve porque ya tenemos sus números sacados a mano de los filings
para cotejar, y porque es una aseguradora, el formato menos parecido a nuestros perfiles.

Se hizo con **4 llamadas a Fiscal y 2 revisiones locales** (BBG, Summit, `docs/calls`, fotos, SPLC), en pocos minutos.

| # F0 | Pregunta | Resultado | De dónde |
|---|---|---|---|
| 2 | Filing anual | 10-K FY2025, acc. 0001568651-26-000011 (13 feb 2026); 5 10-K, 18 10-Q, 103 8-K desde nov 2020 (S-1 de la IPO incluido) | Fiscal `company_filings` |
| 3 | Summit DCF | ✘ (no está entre los 12 modelos) | MCP de Summit |
| 4 | Consenso BBG | ✘ (no está en `BBG_CONSENSUS.txt`) | archivo |
| 4b | Consenso alterno | ✔ Zacks, trimestres y años 2026–2030 | Fiscal `company_analyst_estimates` |
| 6 | SPLC | ✘ | repo / Drive |
| 7 | Transcripts | ✔ 1T26, 2T26, 3T26 con audio, press release y 10-Q (3T26 también con presentación); lo anterior, PDF de IR | Fiscal `company_ir_events` |
| 7b | Qué trae Fiscal | 4 datasets; **19 KPIs desde 1T20**: primas (directas, cedidas, netas), ingreso por inversiones, miembros por producto, MLR, combined ratio | Fiscal `company_segments_and_kpis` |
| 8 | Tabla de insiders en vivo en el portal | ✘ (OSCR no está en el plan gratuito del portal) | — |
| 10 | Fotos | ✘ | `img/leadership/` |
| 11 | Año fiscal / moneda | diciembre · USD; plantilla "Standard" (costo médico = Cost of Sales) | Fiscal `company_profile` |
| — | Ownership | 20 insiders (Thrive 10.58%, Kushner 8.56%, Bertolini 3.44%); 435 institucionales al 3T26 (BlackRock 7.18%) | Fiscal |
| — | Peers | ALHC, MOH (competidores directos), CNC, HUM, ELV | Fiscal `company_peers` |
| — | Guía | revenue FY2026 $19.0–19.3B | Fiscal (`source: "guidance"`) |

**Cotejo contra los números que sacamos a mano** (`research/oscr/README.md`):

| Dato | A mano (filings) | Fiscal | |
|---|---|---|---|
| Revenue FY2024 | 9,177,564 | 9,177,564 | ✔ |
| Revenue FY2025 | 11,701,427 | 11,701,427 | ✔ |
| Revenue 9M26 | 14,666,712 | 4,647,194 + 4,880,220 + 5,139,298 = 14,666,712 | ✔ |
| Miembros dic 2025 / sep 2026 | 2,042,449 / 2,691,885 | 2,042,449 / 2,691,885 | ✔ |
| Guía de revenue FY2026 | $19.0–19.3B | $19.0–19.3B | ✔ |
| Guía de MLR, SG&A y utilidad operativa | 80.5–81.5% · 15.1–15.6% · $850–950M | **no está** | ✘ |

**Huecos de Fiscal en OSCR:**
- Las métricas ajustadas vienen **vacías** en trimestral.
- Los ratios de gasto administrativo salen en **null**.
- La guía solo trae revenue.
- No hay nada de Investor Day (los PDFs de Oscar vienen como imágenes y hubo que renderizarlos).

**Escalera de capacidades que resulta:**
- **Se pueden construir:** Overview, Results (reales de Fiscal, consenso Zacks y guía del press release), Top Line
  (miembros, primas, MLR), Bottom Line histórico (Fiscal) y forward solo con Zacks, Historic Multiple (precio en vivo
  más denominadores de Fiscal; forward con la historia de Zacks), Peers, Earnings (3 trimestres de transcripts) y
  Management (insiders y 13F de Fiscal, proxy).
- **Quedan ⏭️:** Estimates, Target Multiple, Sensitivity y Submit History, porque no hay modelo Summit (salvo que se
  haga el DCF); y Supply Chain, porque no hay SPLC.
- **Antes de Fiscal**, sin BBG ni Summit, el inventario habría dejado **también** Results sin consenso y Bottom Line
  sin forward, y los reales se capturaban a mano de cada 10-Q.

## Lectura hasta ahora

Vale la pena para **construir y actualizar perfiles**: reales trimestrales con su fuente, KPIs, transcripts el mismo
día del reporte y la evolución del consenso desde 2022. **No sustituye** el consenso de Bloomberg (panel más amplio) ni
el modelo Summit.

## Pendiente

1. Preguntarle a SCBG:
   - la fecha exacta en que termina el trial;
   - si la membresía anual también cubre el plan de API del portal;
   - si el plan pagado mantiene los 5 años de historia de Zacks.
2. ~~Comparar la historia de Zacks con `BBG_CONSENSUS.txt` para UBER~~ — hecho, ver la sección de arriba.
3. ~~Mapear de dónde sale cada dato~~ — hecho: catálogo completo, rastreo de GOOGL y matriz en
   `docs/PROFILE_PLAYBOOK.md` Anexo B.1 + F0 (§6.1 #7/#7b/#8, §6.2) + §20b. La guía de la empresa en Fiscal
   (`company_estimates`) solo es oficial en celdas `source: "guidance"`; el resto lo ajusta Fiscal.
4. Poner el P/E forward de Zacks junto a la serie de Bloomberg en la gráfica de Historic Multiple de AMZN o GOOGL, y
   comparar los años que se traslapan.
5. ~~Inventario de una empresa nueva con Fiscal~~ — hecho con OSCR, ver la sección de arriba.
