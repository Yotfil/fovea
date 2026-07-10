# 00 — Visión y fases

> Nombre del proyecto: **Fovea** — por la fóvea, la zona de la retina donde cae el punto de fijación; el punto rojo focal de la marca es la fóvea proyectada en pantalla.

## Visión

PWA (React) de entrenamiento de lectura rápida en español. Ayuda al usuario a
aumentar su velocidad de lectura (WPM) **sin sacrificar comprensión**: la
comprensión es métrica de primer nivel, no un extra. Diseñada desde su base
para una futura migración a React Native (core puro + Ports & Adapters).

**Tesis de producto:** velocidad que puedes reclamar de verdad. La métrica
estrella es la "velocidad confiable": el mayor WPM al que el usuario mantiene
≥80% de comprensión en tests.

## Principios rectores

1. **Comprensión primero.** Toda velocidad se contrasta con comprensión.
2. **Core puro.** El motor (tokenizador, scheduler, resolvedor de config,
   métricas) es TypeScript sin DOM, sin React, sin Firebase. La UI y los
   servicios son adapters.
3. **Migrable a React Native.** Toda dependencia web-only vive detrás de un
   puerto o en hojas del árbol de UI.
4. **SDD + TDD.** La spec define comportamientos con casos de prueba
   concretos; Claude Code escribe los tests primero y luego implementa.
5. **Cost-conscious.** Features con costo por uso (IA/OCR) se difieren y se
   diseñan detrás de puertos para enchufar el adapter caro solo cuando el
   core pruebe valor.
6. **Lectura vertical con asterisco.** La lectura de texto rotado 90° es más
   lenta que la horizontal (evidencia empírica); lo que sí se entrena es la
   lectura en columna con visión periférica, y se posiciona como herramienta
   de skimming (captar la idea general), no de lectura completa.

## Fases

### Fase 1 — MVP: Motor RSVP
- Player RSVP con chunk centrado, punto focal (ORP), pausas por puntuación.
- Configuración en vivo (sin detener la lectura): modo manual y modo WPM
  objetivo con ancla (ver `02-spec-motor-rsvp.md`).
- Fuentes de texto: biblioteca (50 textos de dominio público por temas),
  pegar texto (guardar u usar una vez), "Mis textos".
- Auth (Google + email/contraseña), Firestore, persistencia offline.
- Historial de sesiones (umbral de validez) y Progreso básico: WPM reciente,
  racha, gráfica WPM en el tiempo.
- Onboarding de 3 pantallas con prueba RSVP de 15 segundos.

### Fase 2 — Tests de velocidad + comprensión
- 30 lecturas de test (10 fáciles, 10 medias, 10 difíciles) con 5 preguntas
  cada una. Player de test: dial de WPM en vivo, chunk fijo, sin retroceso.
- Segmentos por cambio de velocidad → WPM efectivo ponderado.
- Selección aleatoria excluyendo tests ya hechos; repeticiones con `isRetake`.
- Progreso completo: velocidad confiable + scatter velocidad vs comprensión.

### Fase 3 — Pacer sobre texto real
- Texto completo maquetado; todo en gris claro, el chunk activo en negro
  (colores según tema de lectura), punto rojo pequeño sobre el centro del
  chunk activo como punto de fijación.
- Toggle del punto, config de palabras por chunk y velocidad. Reusa el
  scheduler del core con otro adapter de render.

### Fase 4 — Foto/imagen → texto (OCR)
- Puerto `TextoDesdeImagen`. Adapter inicial barato (OCR on-device +
  limpieza heurística); adapter IA (visión) posterior para extraer solo el
  cuerpo descartando títulos, pies de página y paginado.
- El resultado entra a `customTexts` con `source: "ocr"`.

### Fase 5 — Gimnasio de drills
- Tablas de Schulte, tarjetas de chunking, expansión periférica, modo
  columna/skim vertical, sesión diaria combinada (orquestación de drills).

## Backlog (ideas aceptadas, no priorizadas)
- Meta diaria configurable para la racha (minutos o palabras).
- Al pausar, retroceso salta al inicio de la frase actual.
- Coach adaptativo: sube/baja WPM objetivo según comprensión (estilo lazo de
  feedback ≥90% sube / <70% baja).
- Gradiente guía entre líneas (estilo BeeLine) y negrita de anclaje (estilo
  bionic reading) como modos del pacer.
- Partición de textos largos en partes con posición sincronizada entre
  RSVP y pacer.
