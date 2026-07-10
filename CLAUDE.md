# CLAUDE.md — Fovea

**Fovea** — PWA React de entrenamiento de lectura rápida en español, con
comprensión como métrica de primer nivel. (El nombre viene de la fóvea, la
zona de la retina donde cae el punto de fijación: el punto rojo focal de la
marca.) Documentación completa en `docs/` — es la fuente de verdad.

## Disciplina de trabajo (obligatoria)

1. **Lectura dirigida, no lectura total.** NO leas todos los docs en cada
   sesión: lee SOLO los de la tarea actual según la tabla de ruteo de
   abajo (más `docs/ESTADO.md` para saber dónde vamos). `docs/00` y
   `docs/01` completos solo en la primera sesión o ante dudas de
   arquitectura. Resume tu entendimiento del módulo a construir y
   **confirma con Jef antes de codear**. Si la spec y tu criterio chocan,
   o la tabla no cubre tu tarea, pregunta; no improvises silenciosamente.

   | Tarea | Leer |
   |---|---|
   | Scaffold, tokens, ESLint boundaries | 01 + §5.2–5.4 de 05 |
   | Motor (configResolver, tokenizer, scheduler, sessionMetrics) | 02 (la sección del módulo) |
   | Ports, adapters Firebase, reglas, seed | 03 |
   | Pantallas, navegación, players | 04 + 05 (copy/motion) |
   | Métricas y Progreso | 06 |
   | Onboarding | 04 (flujo primer uso) + 05 (copy) |
   | PWA (manifest, SW, caché) y deploy | 01 (secciones PWA y despliegue) |
   | Contenido y fixtures | 07 + esquemas de 03 |
   | Duda de alcance/fases | 00 |
2. **TDD desde la spec.** Cada módulo del core tiene casos de prueba con
   entradas/salidas exactas en su doc. Escribe PRIMERO esos tests (Vitest),
   verifica que fallan, implementa hasta verde, refactoriza. Los casos de
   la spec son contrato: no los reinterpretes.
3. **Sesiones de planeación ≠ sesiones de código.** Si Jef está definiendo,
   no generes código prematuro.
4. **Commits granulares**: un commit por cambio lógico/cohesivo, sin
   mezclar features — el dueño hace **code review commit a commit**, así
   que cada uno debe ser revisable por sí solo. Mensajes claros en
   español que describen solo lo que lleva ese commit, **sin atribuciones
   auto-generadas** (nada de "Generated with…" ni co-authored-by bots).
5. **Código legible por un junior.** Nombres explícitos, funciones cortas,
   comentarios solo donde el porqué no es obvio. Usa el enfoque más simple
   posible: sin abstracciones extra ni refactors no pedidos. **Un
   componente React por archivo y cada `interface` en su propio archivo**
   (nombrado igual que la interfaz, con barrel `index.ts` que reexporta);
   los `type` alias/uniones van junto a la interfaz con la que se
   relacionan.
6. **Cierre de módulo.** Al terminar: commit + actualizar `docs/ESTADO.md`
   (módulo completado, decisiones tomadas sobre la marcha, qué sigue).
7. **Al compactar**, preserva siempre: lista completa de archivos
   modificados, comandos de test, casos de prueba pendientes y decisiones
   tomadas en la sesión.

## Protocolo de sesión

- **Una sesión = un módulo** de la checklist de `docs/ESTADO.md`. No
  encadenar el módulo siguiente en la misma sesión aunque sobre contexto.
- **Apertura**: leer `docs/ESTADO.md` + los docs de la tabla de ruteo →
  resumir → confirmar con Jef → recién entonces codear.
- **Plan Mode primero** en tareas estructurales o multi-archivo (scaffold,
  navegación, players). Los módulos del core con casos de prueba cerrados
  van directo a TDD sin Plan Mode.
- **Cierre (en orden)**: (1) para módulos no triviales, revisar el diff
  con un subagente en contexto fresco contra la sección de spec
  correspondiente — verificar que todos los casos tienen test y que nada
  fuera del scope cambió; (2) commit granular; (3) actualizar
  `docs/ESTADO.md`.
- **No aceptar reportes de subagentes a ciegas**: verificar las
  afirmaciones clave contra el código real (archivos y comportamientos
  citados) antes de actuar sobre ellas. La responsabilidad del resultado
  no se delega: tests/lint/build en verde siguen siendo el árbitro.

## Flujo de git, PRs y releases (obligatorio)

Ramas: `main` (producción) ← `dev` (integración) ← `feature/*`. La rama
`dev` se crea desde `main` una sola vez al inicio del proyecto. Claude
NUNCA mergea a `dev` ni a `main`: todo entra por PR que el dueño revisa y
mergea en GitHub.

**Ciclo por feature/módulo:**
1. Partir de `dev` actualizado: `git checkout dev && git pull`, luego
   `git checkout -b feature/<nombre-descriptivo>` (p. ej.
   `feature/modulo-4-config-resolver`). Nunca programar directo en `dev`
   ni en `main`.
2. Desarrollar con commits granulares y tests en verde.
3. Pushear: `git push -u origin feature/...`.
4. Entregar al dueño, SIEMPRE en **bloques de código** para copiar tal
   cual (el click directo en la terminal corrompe el link: convierte
   `...` en `…` o corta el `?expand=1`):
   - **Link del PR** con base `dev` preseleccionada:
     `https://github.com/<owner>/<repo>/compare/dev...<rama>?expand=1`
     (NO usar `pull/new/<rama>`, que abre con base `main`).
   - **Descripción del PR** lista para pegar: título de una línea +
     viñetas de qué cambió.
5. Tras el merge, Claude sincroniza: `git checkout dev && git pull`.
6. **NO borrar las ramas** (ni local ni remoto): el dueño las recorre
   para estudiar el código.
7. Si un `git push` falla por autenticación, avisar al dueño (no
   improvisar credenciales).

**Release (`dev → main`):**
1. Con `dev` verde (lint + tests + build), crear desde `dev` la rama
   `release/X.Y.Z` que lleva ÚNICAMENTE el bump de versión:
   `npm version <minor|patch> --no-git-tag-version` (sube `package.json`
   + `package-lock.json`), un solo commit. Nada más en esa rama.
2. Pushear y entregar link de PR `release/X.Y.Z → dev`. El dueño mergea.
3. El dueño abre y mergea el PR `dev → main`
   (`.../compare/main...dev?expand=1`); ese merge es el release y dispara
   el deploy. Claude no genera ese PR.
4. Criterio de versión: **minor** si entran features nuevas; **patch** si
   solo son fixes.

**Versión visible en la app:** la versión de `package.json` se inyecta en
build (define de Vite, p. ej. `__APP_VERSION__`) y se muestra en la
pantalla de Perfil/Ajustes, visible tanto en desktop como en mobile, para
verificar qué versión se está viendo tras cada release.

## Reglas de arquitectura (con dientes)

- Capas: `core/` (TS puro) · `ports/` · `adapters/` · `ui/` · `content/`.
- `core/` NO importa React, DOM, Firebase ni otras capas. Configura
  eslint-plugin-boundaries para forzarlo.
- `ui/` nunca importa `adapters/` (composición solo en el composition
  root). Navegación solo vía `useAppNavigation`. Firebase solo vía ports.
- El scheduler usa el puerto `Clock` (jamás `setTimeout` directo en core).
- Constantes calibrables (rangos, multiplicadores de pausa) en
  `core/constants.ts`, un solo lugar.

## Reglas de UI y diseño

- Estilos SOLO con tokens semánticos del único Tailwind config
  (`surface`, `text-primary`, `accent-focal`…). Prohibido hex o primitivos
  en componentes. Temas vía `data-theme` (app) y `data-reading-theme`
  (player/pacer), ver `docs/05`.
- El player es la pantalla más quieta de la app: sin animaciones dentro,
  salvo el chunk. Solo las 5 animaciones listadas en `docs/05`.
- Respetar `prefers-reduced-motion` según `docs/05`.
- Copy en español, verbos activos, vocabulario consistente ("práctica",
  "test", "texto", "grupo de palabras").

## Reglas de datos y seguridad

- **Cero secretos hardcodeados.** Config por `import.meta.env`;
  `.env.example` versionado, `.env.local` fuera del repo.
- Toda frontera de datos (Firestore, texto pegado) valida con Zod; los
  tipos TS se derivan con `z.infer`.
- Los documentos de usuario llevan `schemaVersion` para permitir
  migraciones cuando el modelo evolucione.
- `firestore.rules` en el repo: contenido read-only autenticado; datos de
  usuario scoped a `request.auth.uid`.
- Solo se persisten sesiones válidas (≥60s activos Y ≥200 palabras netas).

## Testing

- Core: TDD estricto, cobertura ~100% (funciones puras, Clock falso).
- UI: React Testing Library solo para flujos clave (práctica completa,
  config en vivo, test completo con preguntas).
- El seed valida contenido con Zod y verifica la rúbrica INFLESZ
  (`docs/07`).

## Orden de construcción (Fase 1)

La checklist canónica de los 15 módulos, su estado y el próximo paso viven
en **`docs/ESTADO.md`** — única fuente de verdad del avance; no duplicar
aquí. Secuencia general: scaffold+tokens → core (TDD módulo a módulo) →
ports/adapters Firebase → UI → PWA+deploy.

Fases 2–5: ver `docs/00`. No adelantar features de fases futuras, pero sí
respetar sus puertos ya definidos (p. ej. `TextoDesdeImagenPort` se declara
cuando toque Fase 4, no antes).
