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
3. Poner el P/E forward de Zacks junto a la serie de Bloomberg en la gráfica de Historic Multiple de AMZN o GOOGL, y
   comparar los años que se traslapan.
4. Opcional: hacer con Fiscal el inventario de datos de una empresa nueva y medir cuánto trabajo ahorra.
