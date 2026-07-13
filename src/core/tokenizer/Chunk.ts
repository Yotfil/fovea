// Unidad que el scheduler muestra de una vez (docs/02 §2.2). El módulo 6
// (duración de chunk) evalúa el último token y el tamaño a partir de
// `tokens`; la UI muestra `tokens.join(' ')`.

export interface Chunk {
  /** Palabras del chunk, en orden. */
  tokens: string[];
  /** true si tras este chunk hay un salto de párrafo. */
  endOfParagraph: boolean;
}
