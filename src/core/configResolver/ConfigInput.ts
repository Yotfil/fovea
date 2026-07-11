// Entrada de resolverConfig (docs/02 §2.1). Qué campos son requeridos
// depende del modo; la UI siempre envía los del modo activo.

export type ModoConfig = 'manual' | 'wpmObjetivo';

/**
 * En modo wpmObjetivo, el ancla indica cuál variable fija el usuario:
 * - "chunk": fija chunkSize y el motor resuelve durationMs.
 * - "duracion": fija durationMs y el motor resuelve chunkSize.
 */
export type Anchor = 'chunk' | 'duracion';

export interface ConfigInput {
  modo: ModoConfig;
  /** Requerido en modo manual y en wpmObjetivo con anchor "chunk". */
  chunkSize?: number;
  /** Requerido en modo manual y en wpmObjetivo con anchor "duracion". */
  durationMs?: number;
  /** Requerido en modo wpmObjetivo. */
  targetWpm?: number;
  /** Requerido en modo wpmObjetivo. */
  anchor?: Anchor;
}
