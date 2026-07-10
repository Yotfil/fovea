# 07 — Contenido: lecturas de test y biblioteca

El contenido NO lo genera Claude Code: se entrega como archivos de datos en
`content/` (creados en las sesiones de documentación con Claude) y se sube
con el script de seed. Este documento define su formato y estándares.

## 7.1 Lecturas de test (30)

- **Autoría**: textos 100% originales (escritos por Claude en sesiones de
  contenido). Nada de fuentes de internet: los tests exigen control fino de
  dificultad y cero riesgo de derechos.
- **Cantidad**: 10 fáciles, 10 medias, 10 difíciles. En español.
- **Molde fijo** (para que la dificultad sea comparable):
  - 250–400 palabras.
  - 5 preguntas de opción múltiple, 4 opciones, 1 correcta.
  - Mezcla por dificultad: fácil = 4 literales + 1 inferencial;
    medio = 3 + 2; difícil = 2 + 3, con distractores plausibles que exigen
    haber comprendido, no solo recordado.

### Rúbrica de dificultad (verificable)
Índice **INFLESZ/Szigriszt** (estándar de legibilidad para español) +
criterios cualitativos:

| Nivel | INFLESZ | Frases | Discurso | Vocabulario |
|---|---|---|---|---|
| Fácil | >65 | ~10–15 palabras | narrativo concreto | cotidiano |
| Medio | 40–65 | 15–25 palabras | expositivo/divulgativo | algo específico |
| Difícil | <40 | largas, subordinadas | argumentativo/técnico | abstracto |

El script de seed calcula INFLESZ de cada lectura y falla si no cae en el
rango de su nivel declarado (implementar `core/legibilidad/inflesz.ts` con
sus casos de prueba; fórmula de Szigriszt-Pazos: 206.835 − 62.3·(sílabas/
palabras) − (palabras/frases)).

## 7.2 Biblioteca de práctica (50)

- **Fuente**: dominio público real — autores fallecidos hace más de 80 años
  (plazo colombiano: vida + 80), obra original en español (no traducciones,
  que tienen derechos propios). Candidatos: Horacio Quiroga, Bécquer,
  Cervantes, Rubén Darío, Amado Nervo, Emilia Pardo Bazán, Ricardo Palma,
  fábulas clásicas.
- **Prohibido**: obra protegida (p. ej. Narnia, Harry Potter) y cualquier
  texto "encontrado en internet" sin verificación de dominio público.
- Cada texto lleva `author` y `sourceNote` (obra y origen).
- **Longitud**: 800–2.500 palabras (a 300 WPM: sesiones de ~3–8 min). Los
  que excedan se parten en partes con `part: { order, of }`.
- **8 temas** (~6–7 textos por tema): Aventura y viajes · Misterio y terror
  · Fábulas y leyendas · Naturaleza y animales · Historia y crónicas ·
  Humor y costumbres · Amor y drama · Reflexión y ensayo breve.

## 7.3 Formato de archivo

`content/test-readings/*.json` y `content/library/*.json`, validados por
los esquemas Zod de `03-modelo-de-datos.md`. Un archivo por lectura/texto.
El seed calcula `wordCount` (misma tokenización del core, para que el
tiempo estimado en la UI cuadre con el motor).

## 7.4 Estado

- [ ] Redactar 30 lecturas de test (pendiente, sesiones de contenido).
- [ ] Curar 50 textos de dominio público (pendiente, sesiones de contenido).
- Claude Code puede desarrollar toda la app con 2–3 lecturas y 3–4 textos
  de muestra que se incluirán como fixtures; el contenido completo se
  seedea después sin tocar código.
