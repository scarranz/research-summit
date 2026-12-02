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

## Lectura hasta ahora

Vale la pena para **construir y actualizar perfiles**: reales trimestrales con su fuente, KPIs, transcripts el mismo
día del reporte y la evolución del consenso desde 2022. **No sustituye** el consenso de Bloomberg (panel más amplio) ni
el modelo Summit.

## Pendiente

1. Preguntarle a SCBG:
   - la fecha exacta en que termina el trial;
   - si la membresía anual también cubre el plan de API del portal;
   - si el plan pagado mantiene los 5 años de historia de Zacks.
2. Comparar la historia de Zacks con `BBG_CONSENSUS.txt` para UBER en las mismas fechas: ¿las curvas se mueven igual?
3. Poner el P/E forward de Zacks junto a la serie de Bloomberg en la gráfica de Historic Multiple de AMZN o GOOGL, y
   comparar los años que se traslapan.
4. Opcional: hacer con Fiscal el inventario de datos de una empresa nueva y medir cuánto trabajo ahorra.
