# 05 — Design system

Objetivo: una identidad propia, no una plantilla. La materia prima del
producto es la tipografía (palabras apareciendo con ritmo), así que la
tipografía es protagonista, y la audacia se gasta en UN solo lugar: el
**punto focal rojo**, elevado a elemento firma de la marca.

## 5.1 Elemento firma: el punto focal

- Es el ORP del player, el punto del pacer, el logo, el splash y la
  microanimación de carga (el punto pulsando al ritmo del countdown 3‑2‑1).
- Es el ÚNICO acento de color de la app. Todo lo demás, sobrio y quieto.
- Cada tema de lectura define su `accent-focal` calibrado (el rojo que vibra
  sobre negro apaga sobre crema): mismo rojo conceptual, hex ajustado, con
  contraste verificado sobre los cuatro fondos.

## 5.2 Tokens en dos capas (único Tailwind config)

- **Primitivos**: hex nombrados (paleta de 4–6 colores + escala de grises).
- **Semánticos**: `surface`, `surface-raised`, `text-primary`,
  `text-secondary`, `text-dim`, `text-active`, `accent-focal`, `border`,
  `success`, `danger`.
- Implementación: CSS variables; un tema = mapeo semánticos→primitivos.
  `data-theme` en el contenedor raíz (tema de app) y `data-reading-theme`
  en el contenedor del player/pacer (tema de lectura), independientes.
- **Regla dura (CLAUDE.md):** los componentes solo usan tokens semánticos.
  Nunca hex, nunca primitivos. Agregar un tema = editar un archivo.
- NativeWind consumirá el mismo config en React Native.

## 5.3 Temas

Dos ejes independientes en la config del usuario:

- `theme.app`: **Claro / Oscuro / Sistema** (default Sistema) — navegación
  y pantallas generales.
- `theme.reading`: solo player RSVP y pacer (default **Noche**):
  - **Noche**: fondo casi negro, texto cálido tenue.
  - **Papel**: crema suave, texto tinta (sepia clásico de lectura).
  - **Blanco puro**: máximo contraste.
  - **Gris neutro**: bajo estímulo.

Los hex concretos de cada tema los propone Claude Code en el primer PR de
design tokens siguiendo estas descripciones, y se calibran probando.
Prohibidos los tres clichés de diseño generado por IA: crema+serif+acento
terracota, negro+verde ácido, y estilo periódico de líneas finas.

## 5.4 Tipografía

- **Display** (los chunks del player y titulares): una fuente con carácter,
  elegida específicamente — no Inter/system-ui. Requisitos: excelente
  legibilidad a tamaño grande, buen render de acentos del español, números
  tabulares para el dial de WPM. Candidatas a evaluar en el primer PR de
  diseño (una serif de lectura contemporánea o una humanist sans marcada).
- **Cuerpo**: complementaria neutra y muy legible.
- **Datos/utilidad**: monospace o tabular para métricas (WPM, tiempos).
- Escala tipográfica definida en el config (roles, no tamaños sueltos).

## 5.5 Motion (las únicas animaciones permitidas)

Regla número uno: **el player es la pantalla más quieta de la app** — nada
se mueve salvo el chunk. Las transiciones viven fuera de él.

1. **Ritual de entrada al player** (el momento orquestado): la UI se
   desvanece, el fondo se aquieta, countdown 3‑2‑1 con el punto focal
   pulsando, primer chunk. ~1.5s total.
2. Transición entre pestañas: fade/slide sutil (≤200ms).
3. Bottom sheet de configuración: slide-up (≤250ms).
4. Feedback de llenado del botón hold (500ms).
5. Microinteracción de resultado de test (aparición del punto en la curva).

`prefers-reduced-motion`: el RSVP sigue funcionando (es la función), pero
countdown y transiciones se simplifican a cambios instantáneos o fades
mínimos. Documentado por animación.

Piso de calidad silencioso: responsive hasta móvil pequeño, foco de teclado
visible, áreas táctiles ≥44px, contraste AA en todos los temas.

## 5.6 Copy (el copy es diseño)

- Verbos activos y específicos: "Guardar texto", no "Enviar". La acción
  conserva su nombre en todo el flujo ("Practicar" → resumen de "práctica").
- Vocabulario consistente: **práctica** (sesión libre), **test** (medición),
  **texto** (contenido), **chunk** se traduce en UI como **"grupo de
  palabras"** (chunk queda como término técnico interno).
- Errores: qué pasó y cómo seguir; sin disculpas ni vaguedad.
- Pantallas vacías: invitación a actuar, no decoración.
- Registro: conversacional, sentence case, sin relleno. Español neutro.
