# 02 — Spec del motor RSVP (core)

Módulos del core: `tokenizer`, `configResolver`, `scheduler`, `sessionMetrics`.
Todos son TS puro. Claude Code implementa cada uno con TDD desde los casos
de esta spec.

## 2.1 Modelo de configuración

Tres variables amarradas por una fórmula:

```
WPM = chunkSize × 60000 / durationMs
```

### Rangos duros (constantes en `core/constants.ts`)
- `chunkSize`: entero, **1 a 5** palabras.
- `durationMs`: **100 a 2000** ms.
- `wpm`: **60 a 1000**.

### Modos
- **`manual`**: el usuario fija `chunkSize` y `durationMs`; el motor calcula
  y muestra el WPM resultante.
- **`wpmObjetivo`**: el usuario fija `targetWpm` y un **ancla**:
  - `anchor: "chunk"` → el motor resuelve `durationMs`.
  - `anchor: "duracion"` → el motor resuelve `chunkSize`.

### Reglas de resolución
1. Clampear toda entrada a su rango **antes** de resolver.
2. Si la variable resuelta viola su rango, clampearla y **recalcular** la
   otra variable libre para respetar el WPM objetivo; si no es posible,
   ajustar al valor válido más cercano y emitir un aviso (`warnings[]`).
3. Cuando se resuelve `chunkSize` (que casi nunca da entero): redondear al
   entero válido más cercano y **micro-ajustar `durationMs`** para que el
   WPM quede exacto. El WPM objetivo es sagrado (es la métrica); la
   duración es la variable flexible.

### API
```ts
resolverConfig(input: ConfigInput): { config: EngineConfig; warnings: Warning[] }
// Función pura, sin efectos. EngineConfig siempre es válida.
```

### Casos de prueba — configResolver
| # | Entrada | Salida esperada |
|---|---|---|
| C1 | manual, chunk=2, dur=400 | wpm=300, sin warnings |
| C2 | manual, chunk=1, dur=400 | wpm=150 |
| C3 | manual, chunk=3, dur=400 | wpm=450 |
| C4 | wpmObjetivo=300, anchor=chunk, chunk=1 | dur=200 |
| C5 | wpmObjetivo=300, anchor=duracion, dur=400 | chunk=2 |
| C6 | wpmObjetivo=300, anchor=duracion, dur=500 | chunk teórico 2.5 → chunk=3 (o 2, el más cercano; 2.5 empata → regla: redondeo half-up ⇒ 3), dur micro-ajustada=600, wpm=300 exacto |
| C7 | wpmObjetivo=1000, anchor=chunk, chunk=1 | dur teórica 60 < 100 → dur=100, warning; recalcula: para wpm=1000 con dur=100 ⇒ sugiere chunk≥2; config final válida más cercana con aviso |
| C8 | chunk=50 (fuera de rango) | clamp a 5 antes de resolver, warning |
| C9 | wpmObjetivo=30 | clamp a 60, warning |
| C10 | wpmObjetivo=60, anchor=chunk, chunk=5 | dur teórica 5000 > 2000 → dur=2000, recalcula chunk=2, wpm=60 exacto, warning |

## 2.2 Tokenizador

- Tokenización por espacios en blanco; cada token = **1 palabra** (los
  tokens con guion interno, p. ej. "socio-económico", cuentan como una).
- Los chunks agrupan N tokens consecutivos pero **nunca cruzan un final de
  frase** (`.`, `?`, `!`, `…` al final de token, incluyendo cierre con
  comillas/paréntesis: `»`, `"`, `)` después del signo).
- El chunk final de una frase o del texto puede tener menos de N palabras.
- Los saltos de párrafo (línea en blanco) se registran como marca
  `endOfParagraph` en el último chunk del párrafo.
- Texto vacío o solo espacios → lista vacía (la UI muestra estado vacío, el
  scheduler no arranca).

### Casos de prueba — tokenizer (N=3 salvo indicación)
| # | Entrada | Chunks esperados |
|---|---|---|
| T1 | "El zorro marrón salta sobre el perro" | [El zorro marrón] [salta sobre el] [perro] |
| T2 | "Hola. Qué tal estás hoy" | [Hola.] [Qué tal estás] [hoy] — el punto corta el chunk |
| T3 | "Fin de párrafo.\n\nNuevo párrafo aquí" | [Fin de párrafo.]{endOfParagraph} [Nuevo párrafo aquí] |
| T4 | "¿Vienes?" (N=2) | [¿Vienes?] |
| T5 | "" | [] |
| T6 | "socio-económico es complejo" (N=2) | [socio-económico es] [complejo] |
| T7 | "«Hola.» Dijo adiós" | [«Hola.»] [Dijo adiós] |

## 2.3 Pausas por puntuación

Multiplicadores sobre la duración base del chunk, evaluados sobre el
**último token** del chunk. Constantes calibrables en `core/constants.ts`:

| Condición | Multiplicador |
|---|---|
| Termina en `,` `;` `:` | ×1.5 |
| Termina en `.` `?` `!` `…` | ×2.0 |
| Marca `endOfParagraph` | ×2.5 (sustituye a la de punto, no se acumula) |
| Palabra >12 caracteres y chunkSize=1 | ×1.3 (acumulable con las anteriores) |

Los multiplicadores **no alteran el WPM nominal** mostrado en la UI. El WPM
**efectivo** (real, con pausas) es el que se guarda en la sesión.

### Casos de prueba — duración de chunk (base 400ms, N=1)
| # | Token | Duración |
|---|---|---|
| P1 | "casa" | 400 |
| P2 | "casa," | 600 |
| P3 | "casa." | 800 |
| P4 | "casa." + endOfParagraph | 1000 |
| P5 | "extraordinariamente" (19 chars) | 520 |
| P6 | "extraordinariamente," (>12 y coma) | 780 (400×1.5×1.3) |

## 2.4 Scheduler

- Consume la lista de chunks + `EngineConfig` + puerto `Clock`.
- Emite eventos `showChunk(chunk, durationMs)`; la UI solo obedece.
- Agenda contra tiempo absoluto esperado (corrección de drift), no contra
  "duración desde ahora".
- Estados: `idle → countdown → playing ⇄ paused → finished`.
- **Countdown 3‑2‑1** al iniciar y al reanudar.
- **Pausa** (tap en pantalla): congela; la UI muestra la frase completa
  alrededor de la posición actual (contexto para resituarse).
- **Retroceso**: tap = chunk anterior; hold = reinicio del texto. Retroceder
  no cambia el estado play/pause (si estaba reproduciendo, sigue; si estaba
  pausado, sigue pausado).
- **Cambio de config en vivo**: aplica desde el siguiente chunk y cierra un
  segmento de métricas (ver 2.5). No detiene la reproducción.

### Casos de prueba — scheduler (con Clock falso)
| # | Escenario | Esperado |
|---|---|---|
| S1 | play con 3 chunks de 400ms | eventos showChunk en t=0, 400, 800; finished en t=1200 |
| S2 | pause en t=600, resume | el chunk 2 se re-muestra tras countdown; el tiempo pausado no cuenta para métricas |
| S3 | back(tap) en chunk 3 | muestra chunk 2; posición máxima sigue siendo 3 |
| S4 | back(hold) | posición 0, estado conserva play/pause previo |
| S5 | cambio chunk 1→3 en vivo en t=600 | segmento 1 cerrado con las palabras hasta t=600; siguientes chunks de 3 palabras |
| S6 | drift: Clock entrega ticks con jitter ±10ms | los disparos se corrigen contra tiempo absoluto (t esperado, no acumulado) |

## 2.5 Métricas de sesión (`sessionMetrics`)

- **Segmento** = tramo con config constante: `{ configSnapshot, palabrasNetas, tiempoActivoMs }`.
- Cada cambio de config cierra un segmento. La sesión guarda `segments[]`.
- **Avance neto**: las palabras re-leídas por retroceso NO se cuentan dos
  veces; se usa la posición máxima alcanzada.
- **WPM efectivo de sesión** = palabras netas totales ÷ tiempo activo total
  (excluye pausas y countdowns) — equivalente al promedio ponderado de los
  segmentos.
- **Sesión válida** (se persiste): `tiempoActivo ≥ 60s` **Y**
  `palabrasNetas ≥ 200`. Ambas condiciones. Flag `completed` según llegó al
  final o abandonó.

### Casos de prueba — sessionMetrics
| # | Escenario | Esperado |
|---|---|---|
| M1 | 300 palabras en 60s activos | effectiveWpm=300 |
| M2 | seg1: 200 palabras a 250wpm; seg2: 100 a 400wpm | effectiveWpm = 300÷(48s+15s)×60 ≈ 285.7 (ponderado por tiempo) |
| M3 | retrocede 2 chunks y los relee | palabrasNetas usa posición máxima; no se duplican |
| M4 | 59s y 500 palabras | inválida (no cumple tiempo) |
| M5 | 90s y 150 palabras | inválida (no cumple palabras) |
| M6 | 61s y 201 palabras, abandonada | válida, completed=false |
| M7 | pausa de 5 min a mitad | tiempoActivo no incluye la pausa |

## 2.6 Punto focal (ORP)

- chunkSize=1: se resalta en color `accent-focal` la letra pivote (~35%
  desde el inicio de la palabra, índice `floor((len−1)×0.35)`), y la palabra
  se alinea horizontalmente para que esa letra caiga siempre en el mismo
  punto de la pantalla (el ojo no se mueve).
- chunkSize≥2: chunk centrado; el punto focal es una marca pequeña
  `accent-focal` en el centro (coherente con el pacer de Fase 3).
- Toggle `showFocalPoint` (config de usuario), compartido con el pacer.

## 2.7 Player de test (Fase 2) — restricciones sobre el motor

- Chunk **fijo**, elegido antes de empezar (cambiarlo a mitad contaminaría
  la medición).
- Solo dial de **WPM** en vivo (modo wpmObjetivo, anchor=chunk).
- **Sin retroceso**; solo pausa.
- Cada cambio de WPM cierra un segmento → de ahí el WPM efectivo del test.
