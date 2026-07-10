# Fovea — Paquete de documentación (SDD)

Documentación completa para handoff a Claude Code.

## Índice

| Doc | Contenido |
|---|---|
| `CLAUDE.md` | Reglas de trabajo, protocolo de sesión, tabla de ruteo de lectura, arquitectura con dientes |
| `docs/ESTADO.md` | Bitácora entre sesiones: checklist canónica de módulos, decisiones, trampas. Se lee al inicio y se actualiza al cierre de cada sesión |
| `docs/00-vision-y-fases.md` | Visión, principios, fases 1–5, backlog |
| `docs/01-arquitectura-y-stack.md` | Capas, reglas de dependencia, stack, Clock, despliegue, SDD+TDD |
| `docs/02-spec-motor-rsvp.md` | Motor RSVP completo con ~35 casos de prueba |
| `docs/03-modelo-de-datos.md` | Firestore, esquemas, selección de tests, reglas de seguridad, seed |
| `docs/04-pantallas-y-flujos.md` | Navegación, players, flujos, estados vacíos |
| `docs/05-design-system.md` | Tokens 2 capas, temas duales, punto focal firma, motion, copy |
| `docs/06-metricas.md` | WPM reciente, velocidad confiable, racha, gráficas + casos |
| `docs/07-contenido.md` | Rúbrica INFLESZ, molde de tests, dominio público, formato |

## Decisiones ya tomadas (no re-abrir sin Jef)

- Timing: fórmula única `WPM = chunk × 60000 / dur`, modos manual y WPM
  objetivo con ancla; rangos 1–5 palabras, 100–2000ms, 60–1000 WPM.
- Firebase Auth (Google + email/contraseña) + Firestore desde el inicio;
  Hosting de Firebase, plan B Netlify.
- Sesión válida: ≥60s activos Y ≥200 palabras netas.
- Textos pegados: el usuario elige guardar o usar una vez.
- 30 lecturas de test originales + 50 textos de práctica de dominio
  público en 8 temas (800–2500 palabras).
- Temas duales independientes: app (claro/oscuro/sistema) y lectura
  (noche/papel/blanco/gris).
- Racha: una sesión válida al día basta (meta configurable → backlog).
- Nombre: **Fovea**.
- Git: `main` ← `dev` ← `feature/*`; PRs con link listo en bloque de
  código; release = `dev → main` precedido por rama `release/X.Y.Z` solo
  con el bump de versión; versión visible en Perfil/Ajustes (desktop y
  mobile).

## Pendientes fuera del código


- Redacción de las 30 lecturas de test y curaduría de los 50 textos
  (sesiones de contenido con Claude; Claude Code arranca con fixtures).
