# 06 — Métricas y pantalla Progreso

Todos los cálculos son funciones puras en `core/metrics/`, computadas en
cliente desde `sessions` y `testResults`. Nada denormalizado.

## 6.1 Los tres números de cabecera

1. **WPM reciente**: promedio ponderado (por tiempo activo) del
   `effectiveWpm` de las últimas **10 sesiones válidas**.
2. **Velocidad confiable** (la métrica estrella): el mayor `effectiveWpm`
   entre `testResults` con `comprehensionPct ≥ 80` y `isRetake == false`.
   Si no hay tests que califiquen: estado vacío que invita a hacer un test.
3. **Racha**: días consecutivos (incluyendo hoy o ayer como último día) con
   al menos **una sesión válida**. El "día" se evalúa en la **zona horaria
   del dispositivo**. (Meta diaria configurable: backlog.)

## 6.2 Las dos gráficas

1. **WPM en el tiempo**: línea con `effectiveWpm` por sesión, eje X
   cronológico. Fuente: `sessions`.
2. **Velocidad vs comprensión**: scatter de `testResults` (excluye
   retakes) — cada test es un punto (x=`effectiveWpm`,
   y=`comprehensionPct`), coloreado por dificultad. Es donde se ve a qué
   velocidad se cae la comprensión.

Componentes de gráfica = hojas del árbol (`<WpmChart data>`): reciben datos
ya procesados por el core; Recharts solo en web.

## 6.3 Historial

Lista cronológica combinada de sesiones y tests: texto, herramienta, WPM,
comprensión (si aplica), fecha. Paginada (query con `limit` + cursor).

## Casos de prueba — métricas
| # | Escenario | Esperado |
|---|---|---|
| G1 | 12 sesiones válidas | WPM reciente usa solo las últimas 10, ponderado por tiempo activo |
| G2 | 3 sesiones (10min@300, 5min@200, 5min@400) | ponderado = (300·10+200·5+400·5)/20 = 300 |
| G3 | tests: (350wpm, 80%), (400wpm, 75%), (300wpm, 90%) | velocidad confiable = 350 |
| G4 | único test que califica es isRetake | velocidad confiable = vacío |
| G5 | sesiones el lun, mar, mié; hoy es mié | racha = 3 |
| G6 | sesiones lun, mar; hoy jue (mié sin sesión) | racha = 0 |
| G7 | sesiones lun, mar; hoy mié sin sesión aún | racha = 2 (ayer cuenta como último día) |
| G8 | sesión a las 23:50 y otra a las 00:10 (tz dispositivo) | dos días distintos |
| G9 | 0 sesiones | WPM reciente y racha en estado vacío, sin NaN |
