# 04 — Pantallas y flujos

Mobile-first. Navegación de pestañas inferiores (patrón que traduce directo
a React Native). Perfil/ajustes como ícono en el header (no quinta pestaña). La pantalla de
Perfil/Ajustes incluye: cuenta (correo / cerrar sesión), temas (app y
lectura) y la **versión de la app** (inyectada desde `package.json` en
build), legible en desktop y mobile.

## Pestañas

### 1. Inicio
- WPM reciente, racha, botón grande **"Practicar ahora"** (retoma la última
  config y ofrece el último texto sin terminar si existe).
- Estado vacío (usuario nuevo): invitación a la primera práctica.

### 2. Leer (hub de textos)
- **Biblioteca**: los 50 textos filtrables por tema; cada tarjeta muestra
  longitud y tiempo estimado al WPM actual del usuario.
- **Pegar texto**: textarea + elección "guardar en mis textos" o "usar una
  vez". Validación Zod (no vacío, límite de tamaño).
- **Mis textos**: guardados del usuario. Aquí entra el OCR en Fase 4 como
  una fuente más — la pantalla nace preparada (lista con `source` badge).

### 3. Tests (Fase 2)
- Lista de las 30 lecturas agrupadas por dificultad; las hechas se muestran
  marcadas con su puntaje.
- Botón **"Test aleatorio"** con selector de dificultad. Si la dificultad
  está agotada: aviso "completaste todas las [dificultad]" + opción de
  repetir (se marca `isRetake`).

### 4. Progreso
Ver `06-metricas.md`. Cabecera con 3 números, 2 gráficas, historial.

## Pantallas fullscreen (fuera de pestañas)

### Player RSVP (práctica)
- Minimalista: chunk centrado con punto focal, barra de progreso sutil.
- **Tap en pantalla** = pausa/reanudar. En pausa se muestra la frase
  completa alrededor de la posición actual.
- **Botón configuración**: al tocarlo despliega el panel (bottom sheet) SIN
  detener la lectura; al volverlo a tocar se oculta. Contiene: modo
  manual/WPM objetivo, ancla, sliders de chunk, duración y WPM, toggle del
  punto focal. Los cambios aplican en tiempo real (cierran segmento).
- **Botón retroceso**: tap = chunk anterior; mantener presionado (~500ms,
  con feedback de llenado) = reiniciar texto. Implementado con el hook
  `useLongPress(onTap, onHold)` (pointer events + `touch-action: none`,
  `user-select: none`, `-webkit-touch-callout: none`; cancela en
  `pointerleave`/`pointercancel`; equivalente de teclado documentado).
- Countdown 3‑2‑1 al iniciar/reanudar.
- Usa el tema de **lectura** (`theme.reading`), no el de app.

### Fin de sesión de práctica
- Resumen: palabras, WPM efectivo, tiempo. Acciones: "Leer de nuevo" /
  "Otro texto". Si la sesión no alcanzó el umbral de validez, el resumen se
  muestra igual pero se indica que no se guardó en el historial.

### Player de test (Fase 2)
- Igual al player RSVP pero: dial de WPM siempre visible, chunk fijo
  (elegido en la pantalla previa), **sin retroceso**, solo pausa.
- Al terminar → **Preguntas**: una por una, sin volver atrás.
- → **Resultado**: WPM efectivo, comprensión, y dónde cae ese punto en la
  curva velocidad/comprensión del usuario.

### Pacer (Fase 3)
- Texto completo maquetado; todo el texto en tono atenuado y el chunk
  activo resaltado (tokens `text-dim` / `text-active` del tema de lectura).
- Punto `accent-focal` pequeño sobre el centro del chunk activo (toggle).
- Mismo panel de configuración en vivo que el player RSVP.

## Flujos

- **Practicar**: Leer → elegir texto → Player → resumen → vuelve a Leer.
- **Test**: Tests → elegir/aleatorio → (elegir chunk) → Player con dial →
  preguntas → resultado → vuelve a Tests.
- **Primer uso**: Auth (Google o email/contraseña; registro y recuperación
  de contraseña incluidos) → onboarding de 3 pantallas: (1) qué es RSVP,
  (2) prueba de 15 segundos con texto demo, (3) elegir WPM inicial →
  Inicio.
- **Pegar y leer una vez**: Leer → Pegar → "usar una vez" → Player; al
  terminar no se persiste el texto (la sesión sí, si es válida, con
  `textRef.type: "custom"` e id efímero — decisión: para "una vez" el
  textRef guarda `{ type: "custom", id: "ephemeral" }` + `wordCount`).

## Estados vacíos y errores (copy en `05-design-system.md`)
- Sin conexión: la práctica funciona offline con biblioteca cacheada y
  textos propios; los tests requieren datos ya cacheados o red.
- Error de guardado: reintento automático (Firestore offline) + aviso no
  bloqueante.
