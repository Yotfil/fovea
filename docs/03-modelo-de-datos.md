# 03 — Modelo de datos (Firestore)

Todos los esquemas se validan con **Zod** en la frontera (adapters). Los
tipos TS se derivan de los esquemas Zod (`z.infer`).

## Colecciones

### `testReadings/{id}` — 30 lecturas de test (contenido, solo lectura)
```
title: string
body: string                 // texto plano
wordCount: number            // precalculado en el seed
difficulty: "facil" | "medio" | "dificil"
language: "es"
questions: Question[5]
active: boolean              // retirar sin borrar
```
`Question`:
```
prompt: string
options: string[4]
correctIndex: 0..3
kind: "literal" | "inferencial"
```

### `libraryTexts/{id}` — 50 textos de práctica (contenido, solo lectura)
```
title: string
body: string
wordCount: number
theme: string                // ver 07-contenido.md (8 temas)
author: string
sourceNote: string           // obra y origen (dominio público)
part: { order: number, of: number } | null  // textos largos partidos
active: boolean
```

### `users/{uid}`
```
displayName: string
createdAt: Timestamp
config: {
  mode: "manual" | "wpmObjetivo"
  anchor: "chunk" | "duracion"
  chunkSize: 1..5
  durationMs: 100..2000
  targetWpm: 60..1000
  showFocalPoint: boolean
  theme: {
    app: "claro" | "oscuro" | "sistema"        // default: sistema
    reading: "noche" | "papel" | "blanco" | "gris"  // default: noche
  }
}
```

### `users/{uid}/customTexts/{id}`
```
title: string
body: string
wordCount: number
source: "pasted" | "ocr"
createdAt: Timestamp
```
Al pegar un texto, el usuario elige: guardarlo aquí o usarlo una sola vez
(no se persiste).

### `users/{uid}/sessions/{id}` — historial de práctica
Solo se escriben **sesiones válidas** (≥60s activos Y ≥200 palabras netas).
```
textRef: { type: "library" | "custom", id: string }
tool: "rsvp" | "pacer"
segments: { configSnapshot, palabrasNetas, tiempoActivoMs }[]
effectiveWpm: number
activeMs: number
wordsRead: number            // netas (posición máxima)
completed: boolean
startedAt: Timestamp
```
El `configSnapshot` va congelado en la sesión (el historial es inmutable;
cambiar la config de usuario no lo corrompe).

### `users/{uid}/testResults/{id}`
```
readingId: string
difficulty: "facil" | "medio" | "dificil"   // denormalizada para graficar
segments: { wpm, wordsRead }[]              // uno por cambio de dial
effectiveWpm: number                        // promedio ponderado
answers: { questionIndex, selectedIndex, correct }[]
score: 0..5
comprehensionPct: number
isRetake: boolean
completedAt: Timestamp
```

## Decisiones de diseño

- **El progreso se calcula, no se guarda.** Métricas y gráficas se computan
  en cliente (funciones puras en `core/`) desde `sessions` y `testResults`.
  Sin contadores denormalizados. Si algún día hay miles de sesiones, se
  agrega un agregado — no antes.
- **Tests hechos = derivado.** No hay lista "ya realizados": se deriva de
  los `readingId` presentes en `testResults`.
- **Selección aleatoria de test**: entre las lecturas `active` de la
  dificultad pedida cuyo id NO esté en los resultados del usuario. Si están
  todas hechas → avisar y ofrecer repetir (`isRetake: true`; las
  repeticiones se excluyen de la curva velocidad/comprensión).
- **Persistencia offline de Firestore activada** (PWA): sesiones sin red se
  sincronizan solas.

### Casos de prueba — selección de test (core)
| # | Estado | Esperado |
|---|---|---|
| D1 | 10 fáciles, 0 hechas, random(facil) | cualquiera de las 10 |
| D2 | 10 fáciles, 9 hechas | la única pendiente |
| D3 | 10 fáciles, 10 hechas | `exhausted: true` → UI ofrece retake |
| D4 | lectura con active=false | nunca se selecciona |
| D5 | resultados con isRetake | no alteran el conjunto de "pendientes" (la original ya contaba como hecha) |

## Reglas de seguridad (esbozo para `firestore.rules`)

```
testReadings, libraryTexts: read si request.auth != null; write: false
users/{uid} y subcolecciones: read/write si request.auth.uid == uid
```
Validaciones adicionales en reglas: tamaños máximos de `body` en
`customTexts` (p. ej. 60 KB) y tipos básicos de campos.

## Seed de contenido

Script en `content/seed.ts` (Node) que valida cada lectura/texto con Zod,
calcula `wordCount` y sube a Firestore con la Admin SDK usando credenciales
de entorno (nunca en el repo).
