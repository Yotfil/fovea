# 01 — Arquitectura y stack

## Estilo arquitectónico

Ports & Adapters con core puro. El filtro de toda decisión: **¿sobrevive el
salto a React Native?**

```
src/
  core/      ← TS puro: tokenizer, scheduler, resolvedor de config,
               métricas, selección de tests. PROHIBIDO importar React,
               DOM, Firebase o cualquier otra capa.
  ports/     ← Interfaces: AuthPort, TestReadingsRepo, LibraryRepo,
               CustomTextsRepo, SessionsRepo, TestResultsRepo, Clock,
               (futuro) TextoDesdeImagenPort.
  adapters/
    firebase/ ← Implementaciones de Auth y Repos con Firebase JS SDK.
    web/      ← Clock (performance.now con corrección de drift), storage.
  ui/        ← Componentes, hooks, pantallas, navegación.
  content/   ← Seeds: lecturas de test y textos de biblioteca + script
               de carga a Firestore.
```

### Reglas de dependencia (lint-eables, van al ESLint con eslint-plugin-boundaries)
1. `core/` no importa de ninguna otra capa.
2. `ports/` solo importa tipos de `core/`.
3. `adapters/` implementa `ports/`; nunca es importado por `ui/`
   directamente — la composición ocurre en un único punto de arranque
   (composition root en `main.tsx` / un `container.ts`).
4. `ui/` consume `core/` y `ports/` (vía inyección), jamás `adapters/`.
5. Los componentes navegan con el hook propio `useAppNavigation`, nunca
   importando react-router directamente.
6. Los componentes estilan solo con **tokens semánticos** (ver
   `05-design-system.md`), nunca con hex ni primitivos.

## Stack

| Capa | Elección | Nota de migrabilidad |
|---|---|---|
| Build | Vite + React 18 + TypeScript `strict` | — |
| PWA | vite-plugin-pwa (Workbox) | Estrategia de caché explícita y documentada (lección aprendida de proyectos previos) |
| Estado UI | Zustand | Sin DOM; idéntico en RN. Solo estado de UI/sesión; el estado del motor vive en `core/` |
| Validación | Zod | Todo lo que entra/sale de Firestore y texto pegado |
| Fechas | date-fns | Agnóstico |
| Íconos | lucide-react | Existe `lucide-react-native` con los mismos nombres |
| Backend | Firebase (Auth: Google + email/contraseña; Firestore con persistencia offline) | Detrás de ports; en RN se enchufa `react-native-firebase` sin tocar core/UI |
| Rutas | React Router | Rutas centralizadas en un archivo; en RN → React Navigation detrás de `useAppNavigation` |
| Estilos | Tailwind CSS, **un único config** como fuente de design tokens | NativeWind consume el mismo config en RN |
| Gráficas | Recharts | Web-only pero hoja del árbol: `<WpmChart data>` recibe datos ya procesados por `core/`; en RN se reescribe solo ese componente |
| Tests | Vitest (core, TDD estricto) + React Testing Library (flujos de UI clave) | — |

## El puerto Clock (crítico)

El scheduler **no** usa `setTimeout` a pelo. Usa un puerto `Clock`:

- Producción: `performance.now()` con corrección de drift — los timeouts
  acumulan error y a cientos de chunks el WPM real se desvía del nominal.
  Cada disparo se agenda contra el tiempo absoluto esperado, no contra
  "duración desde ahora".
- Tests: reloj falso que avanza a voluntad (`advance(ms)`), lo que hace el
  timing 100% determinista y testeable.

> **Dónde vive la interfaz.** Como el scheduler (en `core/`) consume el
> puerto y la regla 1 prohíbe que `core/` importe de `ports/`, la interfaz
> canónica de `Clock` vive en `core/scheduler/Clock.ts` (la posee quien la
> consume; inversión de dependencias). `ports/Clock.ts` la **re-exporta**
> (`ports → core` sí está permitido) para catalogarla junto a los demás
> puertos sin crear el ciclo `core ↔ ports`. El adapter `adapters/web` la
> implementa.

## Despliegue

- **Principal: Firebase Hosting.**
- **Plan B: Netlify** (si persiste el problema de login de la Firebase CLI).
  La configuración de headers de caché PWA se documenta para ambos destinos
  (equivalente `_headers` en Netlify / `firebase.json` headers en Hosting).
- Regla de caché PWA: `index.html` con `no-cache`; assets con hash con
  `max-age` largo e `immutable`.

## Seguridad

- **Cero secretos hardcodeados** (contrato de ingeniería vigente). Config de
  Firebase vía variables de entorno de Vite (`import.meta.env`); el archivo
  `.env.local` fuera del repo, con `.env.example` versionado.
- Reglas de Firestore en el repo y desplegadas junto con la app (ver
  `03-modelo-de-datos.md`).

## Metodología: SDD + TDD

- La spec (estos documentos) es la fuente de verdad e incluye **casos de
  prueba con entradas y salidas exactas**.
- Claude Code trabaja módulo a módulo: escribe primero los tests desde los
  casos de la spec (rojo), implementa hasta verde, refactoriza.
- `core/`: TDD estricto, cobertura objetivo ~100% (son funciones puras).
- `ui/`: tests de integración ligeros de los flujos clave (iniciar sesión de
  práctica, cambiar config en vivo, completar un test), no TDD por
  componente visual.
