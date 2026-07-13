# ESTADO — bitácora entre sesiones

Claude Code: lee este archivo al inicio de cada sesión y actualízalo al
cierre de cada módulo. Es la memoria de trabajo del proyecto.

## Fase actual: 1 (MVP RSVP)

## Checklist Fase 1

- [x] 1. Scaffold: Vite + TS strict + Tailwind tokens + ESLint boundaries + CI
- [x] 2. Design tokens iniciales (paleta/tipografías propuestas, aprobación de Jef)
      — propuesta aprobada por Jef en la sesión 1; la calibración fina de los
      hex se hará viendo la demo en pantalla (la demo de `App.tsx` muestra los
      4 temas de lectura justo para eso)
- [x] 3. core/constants.ts
- [x] 4. core/configResolver (casos C1–C10)
- [x] 5. core/tokenizer (casos T1–T7)
- [x] 6. core/duración de chunk (casos P1–P6)
- [x] 7. core/scheduler + puerto Clock (casos S1–S6)
- [x] 8. core/sessionMetrics (casos M1–M7)
- [ ] 9. Ports + adapters Firebase (Auth, repos) + firestore.rules + emuladores
- [ ] 10. UI: navegación y pestañas
- [ ] 11. UI: player RSVP (panel en vivo, useLongPress, countdown)
- [ ] 12. UI: hub Leer (biblioteca, pegar, mis textos) + fixtures de contenido
- [ ] 13. UI: fin de sesión + Progreso básico (WPM reciente, racha, gráfica)
- [ ] 14. Onboarding (3 pantallas con prueba de 15s)
- [ ] 15. PWA (manifest, SW, caché documentada) + deploy Firebase Hosting

## Decisiones tomadas sobre la marcha

- **Tailwind 3.4, no v4**: v4 es CSS-first y rompe "un único config JS como
  fuente de tokens que NativeWind consume en RN" (docs/01). Revisar cuando
  NativeWind soporte v4.
- **Los primitivos viven en `src/styles/tokens.css`** (no en
  `tailwind.config.ts`): un tema = un bloque en ese archivo; el Tailwind
  config expone SOLO semánticos y **reemplaza** la paleta por defecto, así
  ni hex ni `red-500` compilan en componentes.
- **Valores de tema en español**: `data-theme="claro|oscuro"`,
  `data-reading-theme="noche|papel|blanco|gris"`.
- **Tipografías** (aprobadas por Jef): display **Literata** (tiene `tnum`,
  verificado con fonttools — el dial de WPM puede usarla con
  `tabular-nums`), cuerpo **Inter**, datos **JetBrains Mono**; self-hosted
  vía Fontsource (PWA offline futura).
- **React fijado a 18** (create-vite ya trae 19; docs/01 pide 18).
  **TypeScript ~5.9** (typescript-eslint aún no soporta TS 7) y
  **ESLint 9** (los plugins aún no soportan ESLint 10).
- **Boundaries**: los archivos sueltos en la raíz de `src/` (main.tsx,
  App.tsx…) quedan sin clasificar a propósito = composition root que puede
  importar adapters. `ui` NO puede importar `content` (docs/01 regla 4:
  el contenido llega a la UI por repos/ports); `content` sí puede importar
  `core` (los seeds validarán con esquemas/tipos del core).
- **`npm test` corre `vitest run`** (no watch); `npm run test:watch` para
  TDD local.
- **Alcance de `core/constants.ts`** (decidido por Jef en la sesión 2):
  SOLO rangos duros y multiplicadores de pausa (docs/02 §2.1 y §2.3).
  Los umbrales de sesión válida (§2.5: 60 s / 200 palabras) se agregarán
  con el módulo 8 y el factor ORP (§2.6: 0.35) con el módulo 11.

- **configResolver (módulo 4, decididos con Jef en la sesión 3):**
  - En C7 (y todo choque de rango de la variable resuelta) se recalcula la
    variable libre para mantener el WPM objetivo **exacto** (regla 2: "el
    WPM objetivo es sagrado"); no se conserva el ancla del usuario.
  - `Warning = { codigo, mensaje }`: `mensaje` en español listo para
    mostrar al usuario; `codigo` estable para tests/UI
    (`entrada-clampeada` | `resolucion-ajustada` | `wpm-inalcanzable`).
  - `durationMs`/`wpm` resultantes pueden ser fraccionarios: no se
    redondean, el WPM exacto manda.
  - En la recuperación de la regla 2, si el chunk redondeado half-up deja
    la duración exacta fuera de rango, se corrige al entero del otro lado
    (ceil si la duración quedó corta, floor si larga). Con `Math.round` a
    secas se declaraba inalcanzable un WPM alcanzable (p. ej. objetivo 650
    con chunk=1) — lo detectó la revisión con subagente del cierre.
  - Con los rangos actuales de constants.ts todo WPM de 60 a 1000 tiene
    solución exacta; la rama `wpm-inalcanzable` queda como defensa por si
    los rangos se recalibran (por eso no tiene test que la ejercite).

- **tokenizer (módulo 5, decididos con Jef en la sesión 4):**
  - `Chunk` mínimo: `{ tokens: string[]; endOfParagraph: boolean }`, sin
    campo `text` derivado. El módulo 6 saca el último token con
    `tokens[tokens.length-1]` y el chunkSize con `tokens.length`; la UI hace
    `tokens.join(' ')`.
  - `tokenizar(texto, chunkSize)` toma el chunkSize explícito (viene del
    `EngineConfig` del configResolver); no tiene default.
  - Sets de puntuación (`FINALES_DE_FRASE`, `CIERRES_ENVOLVENTES`) quedan
    **locales al módulo**, no en constants.ts (que por decisión previa es
    solo rangos/multiplicadores).
  - `endOfParagraph` se marca en el último chunk de cada párrafo **menos el
    último del texto** (no hay salto tras el final): coincide con T3.

- **duración de chunk (módulo 6, decididos con Jef en la sesión 5):**
  - Firma `duracionChunk(chunk: Chunk, duracionBaseMs: number): number`. El
    `chunkSize` se lee de `chunk.tokens.length` y el último token de
    `chunk.tokens.at(-1)` (contrato del módulo 5); no recibe el chunkSize
    del config aparte.
  - Multiplicador de pausa **excluyente** (gana el más fuerte):
    `endOfParagraph` ×2.5 → fin de frase ×2.0 → pausa menor ×1.5 → ×1.0. El
    bonus de palabra larga ×1.3 **sí** se acumula sobre él.
  - `endOfParagraph` **domina siempre**: aunque el token termine en coma, es
    ×2.5 y no combina con ×1.5 (sustituye, no acumula).
  - Palabra larga = `tokens.length === 1` **y** longitud del token en crudo
    (con puntuación pegada) `> 12`. Se mide el token completo, no la palabra
    sin el signo: es lo más simple y solo afectaría a una palabra de
    exactamente 12 letras + signo.
  - **No se redondea** la duración (coherente con configResolver: la exactitud
    manda, el scheduler agenda contra tiempo absoluto). Consecuencia: P6
    (400×1.5×1.3) arrastra residuo IEEE754 (780.0000000000001), así que ese
    test usa `toBeCloseTo(780, 6)` en vez de `toBe`; los demás P-casos son
    exactos con `toBe`.
  - Sets de puntuación (`FINALES_DE_FRASE`, `PAUSAS_MENORES`,
    `CIERRES_ENVOLVENTES`) **locales al módulo**, igual criterio que el
    tokenizer (constants.ts solo rangos/multiplicadores).

- **scheduler + puerto Clock (módulo 7, decididos con Jef en la sesión 6):**
  - **Interfaz `Clock` canónica en `core/scheduler/Clock.ts`** (la posee quien
    la consume; DIP). `ports/Clock.ts` la **re-exporta** (`ports→core` sí se
    permite) para catalogar el puerto sin el ciclo `core↔ports` que prohíbe la
    regla 1 de boundaries. `adapters/web` la implementará (módulo 9). Anotado
    en docs/01. `Clock = { ahora(), agendar(cb, ms) → id, cancelar(id) }`.
  - **`crearScheduler(texto, config, clock, callbacks)` recibe el texto crudo**
    (no `Chunk[]`) y tokeniza dentro (reusa `tokenizar`), para poder
    re-tokenizar en vivo al cambiar `chunkSize` (S5) sin cortar la
    reproducción. No es función pura: es una máquina de estados
    (`idle→countdown→playing⇄paused→finished`).
  - **Cuenta regresiva** = prefijo fijo de `PASOS × DURACION` (3×1000ms) antes
    de `playing`, al iniciar y al reanudar (nuevas constantes en constants.ts).
    Retroceder/reiniciar NO disparan countdown (solo la spec lo pide al iniciar
    y reanudar). Los tiempos de la spec (t=0,400…) son relativos al arranque de
    `playing`.
  - **Drift (S6)**: cada chunk tiene un tiempo absoluto esperado
    `T_{i+1}=T_i+d_i`; se agenda `retraso=max(0, T_{i+1}−clock.ahora())`, así el
    jitter no se acumula. El reloj falso del test registra los objetivos
    absolutos agendados para verificarlo.
  - **Cambio de config en vivo**: emite `onCerrarSegmento()` (para métricas,
    módulo 8) y aplica **desde el siguiente chunk**. Si cambia `chunkSize`,
    guarda una re-tokenización pendiente que se consume al terminar el chunk en
    curso (reanuda en el primer chunk con una palabra no mostrada; puede
    re-mostrar alguna, el avance neto usa `palabrasMaximas`). Si solo cambia la
    duración, no re-tokeniza.
  - El scheduler expone `progreso()` (`indiceActual`, `palabrasMostradas`,
    `palabrasMaximas`) como base tokenización-independiente del avance neto que
    consumirá sessionMetrics.

- **sessionMetrics (módulo 8, decididos con Jef en la sesión 7):**
  - **Agregador PURO**, no acumulador con reloj (elegido por Jef ante la
    disyuntiva): `calcularMetricas({ segments, completed }) → ResultadoSesion`.
    `Segmento = { configSnapshot: EngineConfig; palabrasNetas; tiempoActivoMs }`;
    `ResultadoSesion = { effectiveWpm, palabrasNetasTotales,
    tiempoActivoTotalMs, valida, completed }`. El scheduler (o la composición)
    mide `tiempoActivoMs` sin pausas ni countdowns y entrega `palabrasNetas` =
    posición máxima; sessionMetrics NO consume `Clock`.
  - Consecuencia en los tests: cada caso M construye segmentos directamente.
    **M7** (pausa excluida) se vuelve trivial a este nivel —la pausa nunca entra
    en `tiempoActivoMs`—; la exclusión real de pausas la probará el scheduler/
    composición al medir el tiempo, no este agregador. **M3** se prueba como un
    segmento cuyo `palabrasNetas` ya es la posición máxima (S3 cubre el no-doble-
    conteo en el scheduler).
  - `effectiveWpm = palabrasNetasTotales × 60000 / tiempoActivoTotalMs`, **sin
    redondear** (exactitud manda, como configResolver/chunkDuration). M2 usa
    `toBeCloseTo(285.714, 3)`.
  - `valida` exige AMBAS con `>=` inclusivo (límites exactos 60000ms/200 son
    válidos). Sesión sin segmentos → `effectiveWpm=0` (guarda de división por
    cero) y `valida=false`.
  - Umbrales `SESION_VALIDA_MS_MIN=60000` y `SESION_VALIDA_PALABRAS_MIN=200`
    agregados a `constants.ts` (pendientes desde el módulo 3).

## Próximo paso

Módulo 9: **Ports + adapters Firebase** (leer docs/03). Auth + repos, más
`firestore.rules` (contenido read-only autenticado; datos de usuario scoped a
`request.auth.uid`) y emuladores. Aquí `adapters/web` implementará el puerto
`Clock` que el scheduler consume (pendiente desde el módulo 7). Cierra el core
de Fase 1: los siguientes módulos (10–15) ya son UI/PWA. Es tarea estructural
multi-archivo → **abrir con Plan Mode** tras leer docs/03, no directo a TDD.

## Trampas conocidas / no repetir

- En esta máquina `npm install` puede fallar con EACCES en la caché
  (`~/.npm`); usar `--cache` apuntando a un directorio temporal local.
- Los temas de lectura NO definen `success`/`danger` (heredan del tema de
  app): si el player llega a mostrar feedback de éxito/error, revisar
  contraste (p. ej. app Oscuro + lectura Papel hereda verde claro sobre
  crema).
- El puerto 5173 puede estar ocupado por otro proyecto; Vite salta a 5174.
  No matar procesos Vite con `pkill` (tumbó un server ajeno en la sesión 1).
- El tokenizer cierra frase con los cierres envolventes que lista la spec
  (`»`, `"`, `)`), NO con comillas tipográficas de cierre `”` `’`. Si el
  contenido real (docs/07) las usa y una frase no corta donde debería,
  ampliar `CIERRES_ENVOLVENTES` en `tokenizar.ts` (y confirmar con la spec).
