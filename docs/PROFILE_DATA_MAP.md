# Mapa de datos de un perfil (PROFILE DATA MAP)

**Qué es.** La lista completa de los datos que necesita un perfil de empresa. Para cada dato dice:
- de qué fuente sale y por qué esa;
- qué hacer si esa fuente no lo tiene;
- en qué archivo se guarda;
- cuándo y cómo se actualiza;
- cómo se comprueba que el número está bien.

**Para qué.** Es la base de la que va a salir la nueva versión de `docs/PROFILE_PLAYBOOK.md` y de `/build-profile`.
Mientras tanto:
- el **F0** de cada empresa nueva se llena con este mapa;
- el **Anexo B.1** de la guía es su versión corta.

Si los dos se contradicen, manda este.

> **Estado de la revisión con SAB (4 dic 2026):** revisados ✅ §2.1 Identidad · §2.2 Reales · §2.3 Segmentos y KPIs · §2.4 Consenso y guía · §2.5 Summit · §2.6 Mercado · §2.7 Peers · §2.8 Llamadas · §2.9 Gobierno · §2.10 Cadena de suministro · §2.11 Miscellaneous · §3 Eventos · §4 F0. **Revisión terminada.** Pasado a `PROFILE_PLAYBOOK.md` (§0 regla 10, §1, §6, OV-1, OV-2, §12, MG-OWN, §15b, §20b, Anexos B–D), a `docs/profiles/_TEMPLATE.md` y a `/build-profile` el 4 dic 2026.

**Borrador, 3 dic 2026.** Se basa en:
- la evaluación de Fiscal.ai (`docs/references/fiscal-ai/MCP_EVALUATION.md`);
- los cotejos de AMZN (686 números) y GOOGL (941);
- las reglas vigentes de la guía (regla 10, §20b).

Las secciones marcadas **[decide SAB]** están pendientes de su decisión.

---

## 1. Las fuentes

| Fuente | Qué es | Quién llega y cómo | Qué tan fresca | Qué se puede guardar en el repo (es público) |
|---|---|---|---|---|
| **Filings** (SEC: 10-K, 10-Q, 8-K, 20-F, 6-K, DEF 14A, Form 4, 13F) y **IR** (press release, presentación, PDF de la llamada) | El documento primario. **Es lo que se cita** | Claude, desde el PDF completo vía Fiscal (`filing_pdf`) o desde EDGAR. El proxy (DEF 14A) solo está en EDGAR | El día que se publica | Todo, con documento y fecha |
| **Fiscal.ai (MCP)** | Los filings ya convertidos en números: estados financieros, segmentos, KPIs, métricas ajustadas, transcripts, insiders, 13F, peers, consenso de Zacks. Cada número trae el link a su página | Solo Claude. Se saca una vez y se congela | El mismo día del reporte (NVDA 17 nov 2026) | Los números de la empresa, sí, citando el filing. Lo de Zacks, solo con su crédito, y **los ratings y precios objetivo no se guardan** (licencia) |
| **Bloomberg** | Consenso con panel amplio y su historia, métricas que la empresa no publica, SPLC (clientes y proveedores), HDS (tenedores) | El analista exporta (`BBG_CONSENSUS.txt`, `Consensus_Portal.xlsm`, exports de SPLC y HDS) y Claude genera el archivo de la empresa | Cuando el analista exporta | Los números ya procesados en el archivo de la empresa, con `asOf`. **El export en bruto nunca** (se queda en Drive) |
| **MCP de Summit** | El modelo DCF de Summit: proyecciones por snapshot, múltiplo, precio objetivo, WACC | Solo Claude. Se congela con la fecha del snapshot (regla 10) | Cuando el analista hace submit del workbook | Sí, con modelo y fecha del snapshot |
| **Massive** | Mercado: precio, market cap, EV, historia diaria, opciones, ratings de Benzinga | Solo el portal, en vivo, a través de las funciones (`liveQuote`, `get-market-history`, `covered-calls-massive`, `sync-ratings`) | En tiempo real | Nada: se lee al cargar la página |
| **El analista** | Elección de peers, calificaciones de Track Record, lectura propia, notas de la llamada (GoodNotes), fotos | En la compuerta de cada unidad | — | Sí, marcado "Our read" o "OURS" |

**Cómo se elige la fuente (en este orden):**
1. **Lo que se cita es siempre el documento primario.** La fuente por la que se sacó el número no se nombra en el pie: se escribe "10-Q 3Q26", nunca "vía Fiscal".
2. **Se usa el camino más rápido que da el mismo número que el documento.** Para lo reportado, eso es Fiscal: en minutos, y con 79–88 % de los números del perfil iguales al dólar en AMZN y GOOGL.
3. **Se cuadra antes de congelar.** Fiscal se equivoca a veces: en GOOGL, la depreciación de 3Q21 y 3Q22 venía con el acumulado de 9 meses. Por eso se toman 3 números al azar por bloque y se comparan contra el filing, siempre contra el estado de flujo de efectivo y contra cualquier trimestre que se vea raro.
4. **Bloomberg solo entra donde es mejor**: consenso, lo que la empresa no publica, SPLC y HDS.
5. **Summit solo da lo del modelo.** No es fuente de reales: los reales del modelo se cuadran contra el filing (ver §5, el EBITDA 2024 de GOOGL).
6. **Massive solo da mercado, y en vivo.** Ningún precio o múltiplo se congela en un panel (regla 10).

---

## 2. Los datos, uno por uno

Columnas:
- **Unidades:** dónde se usa el dato.
- **Fuente:** el camino elegido.
- **Por qué:** la razón de elegirlo.
- **Si no hay:** el respaldo, o qué pasa con la unidad.
- **Archivo:** dónde queda congelado.
- **Se actualiza:** el evento que obliga a refrescarlo (§3).

### 2.1 Identidad de la empresa — ✅ revisado con SAB, 4 dic 2026

| Dato | Unidades | Fuente | Por qué | Si no hay | Archivo | Se actualiza |
|---|---|---|---|---|---|---|
| Ticker, bolsa, moneda, cierre fiscal, 10-K o 20-F | F0, OV-1 | EDGAR, más `company_profile` de Fiscal (bolsa, moneda de cotización y de reporte, CIK, datasets) | Lo que la empresa presenta de verdad; no se adivina por el país | — | módulo `<t>.js` (`STD_FACTS`) | si cambia (rara vez) |
| **Clase de acción** (empresas con dos clases: GOOGL/GOOG, BRK.A/B…) | F0, OV-1, VA-* | **La clase que tenemos en cartera**, fijada a mano en `STD_FACTS`; si no la tenemos, la más líquida (SAB, 4 dic 2026) | Fiscal contesta con una sola clase (se pidió `NASDAQ_GOOGL` y devolvió GOOG): no se toma la suya | — | `STD_FACTS` | si cambia la posición |
| Sector, grupo de industria, industria | F0, donde el perfil muestre el sector (OV-1 no tiene celda propia) | **GICS de `company_profile` de Fiscal** (SAB, 4 dic 2026) | Es el estándar, el mismo de los índices sectoriales del S&P en Market Analysis. Si no coincide con el sector de la tabla `companies` (Yahoo), en el perfil manda GICS | el sector de la tabla `companies` | `STD_FACTS` | si cambia (rara vez) |
| HQ, incorporación, fundación, empleados, dividendo | OV-1 | 10-K: portada, Item 1, Item 5 (PDF vía Fiscal). La ficha de Fiscal no trae estos campos | Es el documento primario y trae fecha | IR | `STD_FACTS` | cada 10-K (empleados) |
| Descripción, cuadrante, productos, timeline | OV-2, OV-3, OV-5, OV-7 | 10-K Item 1, IR, comunicados. **La descripción de `company_profile` de Fiscal no se usa** (SAB, 4 dic 2026): la escribe su IA, no es primaria y usa tono de broker | Texto parafraseado del primario | prospecto (empresa recién listada) | módulo | cada 10-K o cuando haya un hito |
| Fecha del último reporte | §3 (eventos) | `earningsFilingDate` de `company_profile` | Avisa que hubo print y que toca el refresco de §3 | calendario de IR | — (no se guarda) | se consulta en cada sesión |
| Market cap, EV, precio | OV-1, OV-6, VA-* | **Massive en vivo** (`liveQuote`) | Regla 10: lo de mercado nunca se siembra | La celda dice "live quote unavailable" | — | en vivo |

### 2.2 Reales (estados financieros) — ✅ revisado con SAB, 3 dic 2026

| Dato | Unidades | Fuente | Por qué | Si no hay | Archivo | Se actualiza |
|---|---|---|---|---|---|---|
| Revenue, utilidad bruta, operativa, neta, EPS, acciones diluidas (trimestral y anual) | EV-RES-DATA, EV-POST, BL-GEN, VA-HIST | **Fiscal** as-reported (`company_financials_as_reported`); estandarizado para EPS y acciones. **Acciones = las diluidas del trimestre, como las reporta la empresa** (no utilidad ÷ EPS, ni la anual en el 4Q) | Mismo número que el 10-Q, con link a la página. GOOGL: 300 de 300 en Results | 8-K Ex. 99.1 a mano | `results-data/<t>.js` (`act`) | cada print |
| Líneas de gasto (costo de ventas, R&D, S&M, G&A…) desde ~2019 | BL-GEN (Expense lines) | **Fiscal** as-reported. **Cargos extraordinarios en línea propia (multas, deterioros, reestructuras) se suman a la línea de gasto donde caen, con una nota** que diga el cargo y el monto | GOOGL: 160 de 161; la diferencia es G&A 2019 con la multa de la Comisión Europea, que el perfil suma | 10-K a mano | módulo `<t>-bl-data.js` (`A_OPEX`, `A_OPEXQ`) | cada print |
| CFO, capex, FCF, D&A, SBC | EV-RES-DATA, BL-GEN, VA-HIST | **Fiscal** as-reported del flujo de efectivo, **cuadrado contra el 10-Q**. Control automático: la suma de los 4 trimestres = el anual, cada año. **D&A para el EBITDA = la línea de D&A del flujo, sin deterioros**; EBITDA ajustado = utilidad operativa + D&A + SBC | Rápido, pero es donde Fiscal falla: los trimestres pueden venir con el acumulado del año | 10-Q a mano | `results-data`, `<t>-bl-data.js`, `<t>-histmult-data.js` | cada print |
| Caja e inversiones; deuda | VA-HIST, deuda neta | Caja: **Fiscal**. Deuda: **nota de deuda del 10-Q** (PDF vía Fiscal). **Deuda = solo la financiera** (bonos, papel comercial, porción circulante); sin arrendamientos | La caja coincide 30 de 30 en GOOGL. La deuda de Fiscal no trae bien la porción circulante (13 de 30) | XBRL de EDGAR | `<t>-histmult-data.js` | cada print |
| Métricas ajustadas (Adj. EBITDA, Adj. EPS, FCF ajustado) | EV-RES-DATA, EV-POST | **Fiscal** `company_adjusted_metrics` | UBER 1Q–3Q26 exactas, con link al release | press release a mano. Algunas empresas no tienen (OSCR) | `results-data` | cada print |
| Cifras reexpresadas | todas | **Siempre la última reexpresada**, con una nota que diga qué cambió y desde qué filing | Fiscal ya da la reexpresada; el perfil a veces conserva la original (GOOGL 2021) | — | — | cuando la empresa reexpresa |

### 2.3 Segmentos y KPIs — ✅ revisado con SAB, 3 dic 2026

| Dato | Unidades | Fuente | Por qué | Si no hay | Archivo | Se actualiza |
|---|---|---|---|---|---|---|
| Revenue y utilidad por segmento, por línea de producto y por geografía | OV-4, TL-GEN, TL-SEG, BL-SEG, EV-RES-DATA | **Fiscal** `company_segments_and_kpis`. **Si la empresa reorganiza segmentos:** se pega la historia vieja a la nueva, con una marca visible en el periodo donde cambia la definición (línea vertical + nota que diga qué cambió y desde qué filing) | 100 % de coincidencia en GOOGL (revenue por línea, utilidad por segmento, geografía) | nota de segmentos a mano | `segments-data/<t>.js`, `results-data`, módulo | cada print |
| KPIs operativos (RPO, clics, unidades, gross bookings, tiendas, miembros) | TL-SEG, TL-OTH, EV-RES-DATA | **Fiscal**, KPIs. **Qué KPIs entran:** los que la empresa reporta en el release o comenta en la llamada, más los que el analista escoja de la lista completa de Fiscal; en F0 Claude presenta la lista completa (marcando los que la empresa destaca) y el analista aprueba. **Si a Fiscal le falta un trimestre:** se llena del release a mano y la `note` lo dice | GOOGL: 75 de 83 (backlog y geografía completos). AMZN: RPO el mismo día del reporte | BBG `kpi*`; filing | `segments-data`, `results-data` | cada print |
| Costos por segmento (compensación, otros), D&A y capex por segmento, SBC por función | BL-SEG, BL-GEN | **Nota del 10-K/10-Q leída del PDF** (`filing_pdf`) | No están en los datos ya procesados de Fiscal (AMZN 73 números, GOOGL 56), pero sí en el PDF: la Nota 15 de GOOGL cuadra | XBRL de EDGAR | `<t>-bl-data.js` (`A_TENK`, `SEG_Y`, `SEG_Q`) | cada 10-K; cada 10-Q si la empresa lo da |
| Lo que la empresa no publica (shipping trimestral, días de proveedores, D&A por segmento estimado) | BL-GEN, BL-SEG | **Bloomberg**, export de Bottom Line (`bbg_extract.py`), **siempre marcado "Bloomberg estimate"** para que no se confunda con un dato reportado | Es la única fuente | No se pone; nunca se inventa | `<t>-bbg.js` | con cada export de BBG |
| Definiciones verbatim (segmento, métrica) | TL-SEG, BL-GEN | **10-K** (nota de segmentos, MD&A), del PDF | Tienen que ser textuales | — | `segments-data` | cada 10-K |

### 2.4 Lo que espera el mercado (consenso) y lo que dice la empresa (guía) — ✅ revisado con SAB, 3 dic 2026

**Regla del consenso (SAB, 3 dic 2026):** el consenso **por defecto es Zacks vía Fiscal**, para cualquier empresa. Bloomberg entra cuando la empresa está en el archivo de BBG, y está ahí porque necesitamos más detalle: consenso de KPIs, de segmentos o de métricas que Fiscal no trae. Las empresas más avanzadas quedan **híbridas**: reales de Fiscal, y consenso de BBG donde BBG da el detalle. **Una serie usa una sola fuente** (nunca se mezcla Zacks y BBG en la misma línea), y el pie y la leyenda nombran cuál es.

| Dato | Unidades | Fuente | Por qué | Si no hay | Archivo | Se actualiza |
|---|---|---|---|---|---|---|
| Consenso por periodo (nivel) | EV-RES-DATA, EV-SET, BL-GEN, OV-6, VA-PEERS | **Zacks vía Fiscal** (`company_analyst_estimates`) por defecto: revenue, EBITDA, EBIT, utilidad antes de impuestos, EPS, CFPS. **Bloomberg** (`BBG_CONSENSUS.txt` + `Consensus_Portal.xlsm`, vía `estMatrix`) si la empresa está en el archivo; ahí manda BBG en todas las métricas que trae | Zacks cubre cualquier empresa sin trabajo manual; BBG se reserva para el detalle (KPIs, segmentos, métricas específicas) | Sin Zacks ni BBG: Results va sin consenso | `results-data` (`cons`, `estMatrix.cons`), con la fuente en `source` | con cada print (antes y después) |
| Historia del consenso (revisiones, consenso antes de cada print) | EV-SET (Consensus Evolution), EV-RES (vintage), VA-HIST forward | La misma fuente que el nivel: **Zacks** `history:true` (cada día que cambió, 5 años) o **BBG** (snapshots del archivo) | Una sola fuente y una sola base en toda la serie | — | `results-data` (`estMatrix`) | con cada print |
| Guía de la empresa | EV-RES-DATA, EV-SET | **Press release y transcript**. **Guía implícita:** si la empresa solo da el año, el trimestre que falta se calcula (anual − lo ya reportado), rotulado "implied by FY guidance", con la cuenta en la `note` | Es el rango oficial | Fiscal `company_estimates`, solo las celdas `source:"guidance"`, como aviso de que hay guía nueva. **Nunca** las `guidance_adjusted` ni las `guidance_calculated` | `results-data` (`guide`) | cada print |
| "Consenso" de Fiscal (`agentic_consensus`) | — | **No se usa** | Lo arma una IA, no viene de brokers | — | — | — |
| Ratings y precio objetivo de analistas | Pillars ▸ Valuation | **Massive en vivo** (`sync-ratings`) | Ya funciona en el portal | — (Zacks no se guarda: licencia) | Supabase `analyst_ratings` | en vivo, con caché de 24 h |

### 2.5 El modelo de Summit — ✅ revisado con SAB, 3 dic 2026

**Submits (SAB, 3 dic 2026):**
- **Cómo nos enteramos:** el analista avisa después de cada submit, **y** Claude revisa `list_snapshots` al empezar cualquier trabajo sobre la empresa y en cada print. Si hay un snapshot más nuevo que el congelado, lo dice y propone refrescar.
- **Qué se refresca:** todo junto (serie Summit, Estimates, Setup del próximo print, Submit History, Target Multiple y Sensitivity), para que el perfil nunca muestre dos modelos a la vez.

| Dato | Unidades | Fuente | Por qué | Si no hay modelo | Archivo | Se actualiza |
|---|---|---|---|---|---|---|
| Mapa de etiquetas del modelo | F0-SM | MCP de Summit (`list_metrics`, `get_fundamentals`), validado por el autor del modelo | Es el diccionario para congelar sin errores | ⏭️ | `js/summit-map/<t>.js` | cuando cambia la estructura del workbook |
| Proyecciones por periodo (serie Summit) | EV-RES-DATA, TL-SEG, BL-GEN, BL-SEG, EV-SET | MCP de Summit, congelado con la fecha del snapshot | Regla 10; el navegador nunca llama al MCP | Las series no aparecen | `results-data` (`summit`), `segments-data` (`summit:{}`), `setup.us` | con cada submit |
| Evolución por snapshot | EV-EST | MCP (`emit_evolution.py`) | Necesita al menos 2 snapshots | **Sin modelo Summit: Estimates se arma solo con consenso** (historia de Zacks, o de BBG si está en el archivo), rotulado con su fuente (SAB, 3 dic 2026) | `results-data` (`evolution`) | con cada submit; sin modelo, con cada print |
| Múltiplo, precio objetivo, valor justo, WACC | VA-TM, VA-SUB, VA-SENS | MCP `get_valuation_history`. Lo que trae `quality_flags` se marca con advertencia | La hoja Output del modelo | ⏭️ (o ⛔ si el MCP no trae la valuación) | `submits-data/<t>.js`, `<t>-target-multiple-data.js`, `<t>-sensitivity-data.js` | con cada submit |
| Reales del modelo | — | **No se usan como reales**; se cuadran contra el filing | En GOOGL, el EBITDA ajustado de 2024 (127,701) no incluye la SBC | — | — | — |

### 2.6 Lo de mercado (en vivo) — ✅ revisado con SAB, 3 dic 2026

**Definiciones (SAB, 3 dic 2026):** **EV = market cap en vivo + deuda financiera − (efectivo + inversiones de corto plazo).** Sin inversiones de largo plazo ni participaciones en otras empresas, sin interés minoritario ni preferentes. **Deuda neta = deuda financiera − (efectivo + inversiones de corto plazo).** La misma definición en todo el perfil (Key Facts, Historic Multiple, Peers, Target Multiple, Sensitivity).

| Dato | Unidades | Fuente | Por qué | Si no hay | Archivo | Se actualiza |
|---|---|---|---|---|---|---|
| Precio, market cap, EV | OV-1, OV-6, VA-PEERS, VA-SENS, VA-TM | **Massive** `liveQuote` | Regla 10 | Aviso "live quote unavailable" | — | en vivo |
| Historia diaria de precio (Historic Multiple, Submit History) | VA-HIST, VA-SUB | **Massive** `get-market-history` (**sin desplegar**, pendiente de San) | Regla 10 | "⚑ Live data pending" (§20b, caso 1) | — | en vivo |
| Acciones y deuda en el tiempo | VA-HIST | **Fiscal** (acciones del trimestre), deuda de la nota del 10-Q, escalonadas según la fecha de cada reporte | No es dato de mercado: sale de los filings | XBRL de EDGAR | `<t>-histmult-data.js` | cada print |
| Múltiplos (propios y de peers) | OV-6, VA-PEERS, VA-HIST | **Se calculan en vivo**: precio en vivo ÷ denominador del archivo | Regla 10 | — | — | en vivo |
| Opciones | Derivados | Massive en vivo | — | — | — | en vivo |

### 2.7 Peers — ✅ revisado con SAB, 3 dic 2026

**Reglas (SAB, 3 dic 2026):**
- **Cuándo:** en cada print de la empresa del perfil se refrescan todos sus peers con lo último que haya; cada peer muestra su `asOf`.
- **Otra moneda:** los denominadores de un peer que reporta en otra moneda se convierten a dólares con el tipo de cambio de cierre del periodo y se ajustan por la razón del ADR (p. ej. 1 ADR de TSM = 5 acciones). La nota dice el tipo de cambio, su fuente y la razón.

| Dato | Unidades | Fuente | Por qué | Si no hay | Archivo | Se actualiza |
|---|---|---|---|---|---|---|
| Lista de peers | OV-6, VA-PEERS | **El analista decide**; Fiscal `company_peers` es el punto de partida | La elección es editorial | — | módulo (`A_PEERS`) | cuando el analista quiera |
| Denominadores trailing (ventas, EBITDA, EPS, crecimiento) | OV-6, VA-PEERS | **Fiscal**, estandarizado LTM | Cubre peers sin BBG ni Summit, en una llamada (MSFT: revenue 346,445, EPS 19.15) | filing del peer | `A_PEERS` (`epsT`, `ebitdaT`, `gt`, con `asOf`) | en cada print de la empresa (con `asOf` por peer) |
| Denominadores forward | OV-6, VA-PEERS | La regla del consenso (§2.4): **Zacks vía Fiscal** por defecto; **BBG** si el peer está en el archivo | Cubre cualquier peer | vacío si no hay ninguno | `A_PEERS` (`epsF`, `ebitdaF`, `gf`, con la fuente) | con cada print de la empresa |

### 2.8 Llamadas, notas y texto — ✅ revisado con SAB, 3 dic 2026

**Reglas (SAB, 3 dic 2026):**
- **Dónde se guarda el transcript:** SAB prefería `docs/calls/` en el repo, pero los términos de Fiscal no permiten redistribuir su contenido (ver §5, #8). Por eso: el transcript completo de **Fiscal** va **fuera del repo**, en Drive (`Summit/Docs/…/calls/<TICKER>/`). En el repo solo van las citas que usa el perfil, ya verificadas. El transcript **oficial de IR** (PDF de la empresa) sí puede ir a `docs/calls/`.
- **Cuántas llamadas en una empresa nueva:** **solo los 3 trimestres que trae Fiscal** (SAB, 4 dic 2026; reemplaza la regla de 8 trimestres del 3 dic). Una llamada más vieja se baja del PDF oficial de IR solo si una unidad concreta la necesita.

| Dato | Unidades | Fuente | Por qué | Si no hay | Archivo | Se actualiza |
|---|---|---|---|---|---|---|
| Transcript de la llamada | EV-POST (citas), TL-SEG ("what management said"), BL-GEN | **Fiscal** `company_ir_events_transcript`: el mismo día, con nombre y cargo de quien habla | Rápido y completo. **Solo trae los últimos 3 trimestres** | PDF oficial de IR; `docs/calls/` para lo anterior. Quartr no se conecta | Drive `calls/<TICKER>/` (Fiscal) o `docs/calls/` (PDF oficial de IR) y el módulo `-ce-data.js` (citas) | cada print; **se guarda al momento**, para no perderlo cuando salga de la ventana de 3 trimestres |
| Citas textuales | EV-POST, TL-SEG | El transcript guardado (Drive o `docs/calls/`); se verifica por script palabra por palabra | Regla de citas (§12) | — | `-ce-data.js` | cada print |
| Notas del analista | EV-NOTES | GoodNotes (PDF) del analista | Son su lectura | Semilla desde el transcript | Supabase `company_theme_record` y la semilla `themes-data/<t>.js` | cada print |
| Presentación de resultados (deck) | EV-POST, TL-SEG | IR, por `company_ir_events` de Fiscal (trae el link) | — | — | se cita | cada print |

### 2.9 Gobierno, ejecutivos y dueños — ✅ revisado con SAB, 3 dic 2026

**Reglas (SAB, 3 dic 2026):**
- **Ejecutivos:** los "Executive Officers" que lista el 10-K, más los líderes de segmento que agregue el analista.
- **Participación de insiders:** la de Fiscal (`company_insider_holders`, al día con cada Form 4), refrescada en cada print, citada al Form 4 y con el % del último proxy como referencia.
- **Compras y ventas de insiders:** la llave de Fiscal **del portal** sigue en el plan gratuito. Prueba del 3 dic 2026 con Sync: trae AMZN, GOOGL y META, pero LYFT, SOFI, SN, SPOT y TPL salen "unavailable"; TSM y SPOT además son emisores extranjeros (20-F) y no presentan Form 4. Mientras San no suba esa llave, **en cada print se congelan los últimos 12 meses de transacciones del MCP** (LYFT 165, SOFI 249, SN 49) en el módulo de la empresa; las que el portal sí trae en vivo, siguen en vivo.
- **Tenedores institucionales:** **Fiscal 13F por defecto**; **BBG HDS** si la empresa está en el archivo de BBG (misma regla que el consenso). Con Fiscal se revisa la fecha de cada tenedor: si uno se quedó atrás (Pershing en 1Q26), la tabla lo dice.

| Dato | Unidades | Fuente | Por qué | Si no hay | Archivo | Se actualiza |
|---|---|---|---|---|---|---|
| Ejecutivos (nombre, cargo, desde cuándo, bio) | MG-TEAM, MG-TRACK | Los **Executive Officers del 10-K** + los que agregue el analista; bio y foto de la página oficial | La empresa define la lista | Fiscal `company_insider_holders` (cargo y acciones) | módulo (`execs`), `img/leadership/` | cuando hay cambios (8-K Item 5.02) y en cada 10-K |
| Consejo, comités, estructura de voto | MG-TEAM, MG-GOV | **Proxy DEF 14A** (EDGAR; Fiscal no lo trae) | Es el único documento que lo tiene completo | — | módulo (`board`, `gov`) | cada proxy (anual, abril–mayo) |
| Participación de insiders | MG-OWN | **Fiscal** `company_insider_holders` (al día con cada Form 4), con el % del último proxy como referencia | Está al día; el proxy tiene hasta 12 meses de atraso | proxy | módulo | cada print |
| Compras y ventas de insiders | MG-OWN | Portal en vivo (`sync-management`) si la llave del portal la cubre; si no, **congeladas del MCP** (últimos 12 meses) | La llave del portal sigue en plan gratuito (prueba 3 dic 2026) | Emisor extranjero (20-F): no hay Form 4, se dice en el pie | Supabase (en vivo) o módulo (congelado) | en vivo, o cada print |
| Tenedores institucionales | MG-OWN ("Top holders") | **Fiscal 13F** por defecto; **BBG HDS** si la empresa está en el archivo de BBG | Igual que el consenso: Fiscal cubre todo, BBG da el detalle | — | módulo | cada trimestre (45 días después del cierre) |
| SBC, recompras, dividendos | MG-GOV, BL-GEN | **Fiscal** as-reported (flujo de efectivo); SBC por función, de la nota | Igual que los reales | — | módulo, `<t>-bl-data.js` | cada print |

### 2.10 Cadena de suministro y clientes — ✅ revisado con SAB, 3 dic 2026

**Reglas (SAB, 3 dic 2026):**
- **Fiscal no sustituye al SPLC.** No tiene datos de clientes ni proveedores; lo más cercano son noticias marcadas `customer_event` (`company_news`), que son prensa: sirven para encontrar una relación, que luego se confirma en el filing o se marca *estimate*.
- **Cada cuánto:** el analista exporta el SPLC **cada 6 meses**.
- **Empresa sin export de SPLC:** Customers se arma solo con el 10-K (concentración y clientes que la empresa nombra); Supply Chain queda ⏭️.

| Dato | Unidades | Fuente | Por qué | Si no hay | Archivo | Se actualiza |
|---|---|---|---|---|---|---|
| Clientes (quién dice que le compra) | TL-CUS | **Bloomberg SPLC** (`load_splc.py`) | Es la única fuente estructurada | 10-K (concentración de clientes) | `segments-data` (`customers`) | cada 6 meses |
| Qué le compra cada cliente top | TL-CUS | 10-K, SPLC, llamadas; lo que sale de prensa se marca *estimate* | — | — | `segments-data` (`customers.buys`) | cada 10-K |
| Proveedores | BL-SPLC | **Bloomberg SPLC**, compilado a mano (todavía no hay cargador) | — | ⏭️ | módulo (`A_SPLC_*`) | cada 6 meses |

### 2.11 Lo propio de cada empresa (Miscellaneous) — ✅ revisado con SAB, 4 dic 2026

Cada sub-tab de Misc tiene su propia ficha, y en ella se decide qué datos lleva. Lo que sigue vale para todos.

| Dato | Unidades | Fuente | Por qué | Si no hay | Archivo | Se actualiza |
|---|---|---|---|---|---|---|
| Números de la propia empresa | MISC-* | Las filas de arriba (§2.2–§2.10) | Un número significa lo mismo en todo el perfil | — | el del grupo correspondiente | con su grupo |
| Números de un competidor (p. ej. ASML en TSM, Neto/OXXO en TBBB) | MISC-* | Los filings del propio competidor, vía Fiscal | Es el documento primario del competidor | su IR | `<t>-misc-data.js` | **en cada print de nuestra empresa**, con lo que el competidor haya publicado hasta ese día (igual que los peers de §2.7; SAB, 4 dic 2026) |
| Datos de industria (TrendForce, Counterpoint, IDC…) | MISC-* | **Dos caminos, marcados aparte** (SAB, 4 dic 2026): **(a) públicos**, lo que la firma publicó gratis (comunicado, gráfico público) o lo que una empresa cita en su filing o presentación; **(b) pagados**, los que pasa el analista desde una suscripción o un broker | (a) es el camino por defecto. (b) se acepta, pero queda marcado para poder sacarlo si la licencia lo objeta | la unidad muestra solo lo que tiene fuente | `<t>-misc-data.js`, cada dato con `src: 'public'` o `src: 'paid'` | cuando la firma publica uno nuevo, o cuando el analista lo pasa |
| Dashboards propios del analista que se traen al perfil (TSMC × ASML, SpaceX, ASML deep dive) | MISC-* | **Cada número se vuelve a rastrear hasta su documento primario** (vía Fiscal o el filing) antes de traerlo (SAB, 4 dic 2026). Lo que no se puede rastrear va marcado "Our read" o se deja fuera | El dashboard no es una fuente: el perfil cita documentos | — | `<t>-misc-data.js` | con su grupo |
| **Fund letters: quién está largo y quién corto** | MISC-funds (sub-tab de Misc) | `fund_letters` de Fiscal (SAB, 4 dic 2026) | Muestra qué fondos conocidos tienen tesis pública sobre la empresa | se omite la unidad (⏭️) si hay **menos de 3 cartas en los últimos 12 meses** (SAB, 4 dic 2026) | `<t>-funds-data.js` | cada trimestre, cuando salen las cartas |

**Formato de la tabla de fund letters.** Una fila por carta:
- fondo;
- fecha;
- postura (largo / corto / salió);
- la tesis en una línea, parafraseada, nunca copiada;
- link a la carta.

El pie cita "fund letters, vía Fiscal.ai" con la fecha de corte. Se rige por la misma regla de licencia que el resto de Fiscal (§5 #8): se guarda la paráfrasis y el link, nunca el texto completo de la carta.

## 3. Cómo se actualiza: los eventos

Cada evento dispara una lista fija de archivos que hay que tocar. Así el refresco no depende de acordarse.

**Quién dispara el refresco (SAB, 4 dic 2026):** manual, como hoy. El analista pide actualizar una empresa ("actualiza UBER") y, en esa sesión, Claude revisa **todos** los eventos de la tabla para esa empresa desde la última fecha de su bitácora (print, 10-Q/10-K, consenso, submit de Summit, 8-K de ejecutivos, 13F, fund letters), no solo el que se pidió. Se evaluó una revisión semanal automática en la nube y se descartó: son pocas empresas, y habría que conectar GitHub y Fiscal a la cuenta de claude.ai.

| Evento | Cuándo | Qué se actualiza | Fuente | Quién |
|---|---|---|---|---|
| **Print trimestral** (8-K, release, llamada) | 4 veces al año | `act`, guía, KPIs y segmentos en `results-data` y `segments-data`; EV-POST y las citas; el transcript (el de Fiscal a Drive `calls/<TICKER>/`, el PDF oficial de IR a `docs/calls/`, §2.8); la semilla de Notes; `<t>-bl-data.js` (gastos); `<t>-histmult-data.js` (acciones, caja, deuda); participación de insiders y, si la llave del portal no la cubre, las compras y ventas de los últimos 12 meses (§2.9); SBC, recompras y dividendos; forward de peers (§2.7); números de competidores en Misc (§2.11) | Fiscal (mismo día) + release y transcript; cuadre contra el 10-Q cuando sale | Claude, con el OK del analista. Rutina de §12 |
| **10-Q / 10-K** (días o semanas después del print) | 4 veces al año | Notas: costos por segmento, deuda, SBC por función. En el 10-K, además: empleados, definiciones, Item 1 si cambió, desagregación de ingresos (OV-4) | PDF del filing vía Fiscal | Claude |
| **Consenso** (Zacks y, si aplica, export de BBG) | **Antes y después de cada print de la empresa** (SAB, 3 dic 2026): antes = el día anterior; después = **~1 semana después del print**, para que los brokers alcancen a actualizar sus modelos (SAB, 4 dic 2026) | `estMatrix`/`cons` en `results-data`, `<t>-bbg.js`, forward de peers | Zacks vía Fiscal; `BBG_CONSENSUS.txt`, `Consensus_Portal.xlsm` | Claude saca Zacks; el analista exporta BBG y Claude genera |
| **Submit del modelo Summit** | Cuando el analista hace submit (avisa él; Claude además revisa `list_snapshots` en cada sesión de la empresa y en cada print) | Todo junto: `summit`, `evolution`, `setup.us`, `submits-data`, Target Multiple, Sensitivity | MCP de Summit (confirmar que ya reingestó la hoja Output) | El analista hace submit; Claude congela |
| **Proxy (DEF 14A)** | Una vez al año | Consejo, comités, participación, compensación | EDGAR | Claude |
| **Cambio de ejecutivos** (8-K Item 5.02) | Cuando pasa | MG-TEAM, MG-TRACK | 8-K + página oficial | Claude, con el OK del analista |
| **13F / HDS** | Cada trimestre (+45 días) | Top holders | **Fiscal 13F** por defecto (se revisa la fecha de cada tenedor); **BBG HDS** si la empresa está en el archivo de BBG (§2.9) | Claude saca el 13F; el analista exporta HDS |
| **Fund letters** | Cada trimestre (las cartas salen semanas después del cierre) | MISC-funds (`<t>-funds-data.js`) | `fund_letters` de Fiscal | Claude |
| **SPLC** | Cada 6 meses | TL-CUS, BL-SPLC | Bloomberg SPLC | El analista exporta |
| **Lo de mercado** | Siempre | Nada: se lee en vivo | Massive | — |

**Regla de cada refresco:**
1. Se cambia la fecha en el encabezado del archivo (`updated`, `asOf`, snapshot).
2. **Se compara cada número de los archivos actualizados contra Fiscal** (como en los cotejos de AMZN y GOOGL); solo las diferencias se revisan a mano contra el filing, y se anota qué fuente ganó y por qué (SAB, 4 dic 2026).
3. Se anota en la bitácora `docs/profiles/<T>.md`.
4. Lo viejo no se borra si un panel lo usa como vintage.
5. **Cómo se sube a GitHub:** sin regla fija (SAB, 4 dic 2026). Un refresco puede ir en un PR de una sola empresa o en uno que junte varias, según lo que haya salido esa semana. Lo único fijo: un PR de refresco no mezcla cambios de diseño ni de código.

---

## 4. Qué se pregunta en F0 con este mapa — ✅ revisado con SAB, 4 dic 2026

**Cómo se hace (SAB, 4 dic 2026):** Claude recorre solo toda la lista de abajo (Fiscal, EDGAR, MCP de Summit, archivo de BBG) y le muestra al analista **una sola tabla**: qué fuente va a usar cada unidad. El analista solo decide **los huecos**: falta de modelo Summit, consenso flaco, qué competidores entran, datos de industria pagados, etc. Lo que sigue la regla del mapa no se pregunta.

La lista, grupo por grupo (lo que no hay se marca ⏭️ con su unidad):
- **Identidad (§2.1):** ¿10-K o 20-F, y en qué moneda reporta? ¿Clasificación GICS (de Fiscal)? ¿Tiene dos clases de acción? Si sí, cuál tenemos en cartera.
- **Qué trae Fiscal (§2.2–2.3):** datasets, cuántos KPIs y desde cuándo, si tiene ajustados y si tiene guía.
- **Consenso (§2.4):** Zacks vía Fiscal (`company_analyst_estimates`): qué métricas y cuántos analistas. ¿Está además en el archivo de BBG? **Con menos de 3 analistas** se marca en F0 y se le pide al analista el export de BBG; mientras tanto, Zacks se muestra con "n = X analysts" en el pie (SAB, 4 dic 2026). Si se necesita consenso de KPIs, segmentos o métricas que Fiscal no trae, se le pide al analista agregarla.
- **Modelo Summit (§2.5):** ¿hay modelo? Si no, quedan fuera VA-TM, VA-SUB, VA-SENS y las series Summit; **EV-EST se arma solo con consenso**.
- **Peers (§2.7):** la lista la propone Claude y la elige el analista; forward de cada peer de Zacks, o de BBG si está en el archivo.
- **Llamadas (§2.8):** ¿hay transcripts en Fiscal? Se cargan **solo los 3 trimestres de Fiscal** (a Drive); una llamada más vieja, solo si una unidad la pide (SAB, 4 dic 2026).
- **Gobierno (§2.9):** ¿la llave de Fiscal del portal cubre sus insiders (Sync)? Si no, se congelan del MCP en cada print. ¿Presenta Form 4 (no, si es 20-F)? ¿Tenedores: 13F de Fiscal al día por tenedor, o HDS de BBG?
- **Cadena de suministro (§2.10):** ¿hay SPLC?
- **Misc (§2.11):** qué competidores entran (y si tienen filings en Fiscal); si hay datos de industria y si son públicos o pagados; cuántas fund letters hay en los últimos 12 meses (**3 o más**: va MISC-funds; menos: ⏭️).

---

## 5. Pendientes y decisiones abiertas

| # | Tema | Estado |
|---|---|---|
| 1 | Empresa que no está en el consenso de BBG | ✅ Zacks vía Fiscal por defecto; BBG para el detalle (SAB, 3 dic 2026) |
| 2 | Forward de peers sin BBG | ✅ Zacks, por la misma regla |
| 3 | Cada cuánto se actualizan los peers y el SPLC | ✅ Peers: en cada print de la empresa. SPLC: cada 6 meses |
| 4 | GOOGL: EBITDA ajustado de FY2024 = 127,701 en `results-data/googl.js`, sin SBC (con SBC da 150,486) | Revisarlo en el workbook |
| 5 | ¿Se paga Fiscal después del trial? Este mapa la usa como fuente principal de lo reportado. Sin ella, todo eso vuelve a salir del filing a mano o de EDGAR XBRL | Abierta. Preguntas para SCBG: cuándo termina el trial, si cubre el plan API del portal, si el plan pagado conserva la historia de Zacks |
| 8 | **Licencia de Fiscal.** Los términos públicos ("Terminal Terms", 20 nov 2026) dan uso "solely for legitimate business purposes" y prohíben distribuir. Los archivos congelados quedan técnicamente accesibles: el repo de GitHub es público y Netlify sirve los `.js` sin login | ✅ **Se acepta como con Bloomberg** (SAB, 3 dic 2026): el portal es de uso interno y de negocio, nadie distribuye los datos. Zacks se congela igual que el consenso de BBG. La excepción son los **transcripts completos de Fiscal**: van a Drive (§2.8) |
| 6 | `get-market-history` sin desplegar (Historic Multiple, Submit History) | San |
| 9 | La llave de Fiscal del portal (`FISCAL_AI_API_KEY`) sigue en plan gratuito: insiders en vivo solo para unas ~25 empresas grandes | Preguntar a SCBG si la membresía pagada incluye el plan API; si sí, San cambia la llave en los secretos de Supabase |
| 7 | Script que congele de Fiscal a `results-data` y `segments-data` (hoy los cotejos son a mano en el sandbox) | Después de este mapa, al rehacer `/build-profile` |
