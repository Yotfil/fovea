import type { EngineConfig } from '../configResolver';

// Controller del motor RSVP (docs/02 §2.4). El estado del motor vive en core;
// la UI solo llama a estos métodos y obedece los eventos (ver SchedulerCallbacks).

// Máquina de estados de la reproducción (docs/02 §2.4). El type alias vive
// junto a la interfaz con la que se relaciona (regla de CLAUDE.md).
export type EstadoScheduler =
  | 'idle'
  | 'countdown'
  | 'playing'
  | 'paused'
  | 'finished';

// Progreso de lectura. `palabrasMaximas` (máximo avanzado, no baja al
// retroceder) es la base del avance neto de sessionMetrics (módulo 8); es
// independiente de la tokenización, por eso se mide en palabras y no en índice.
export interface ProgresoScheduler {
  indiceActual: number;
  palabrasMostradas: number;
  palabrasMaximas: number;
}

export interface Scheduler {
  /** idle → countdown (3·2·1) → playing. */
  play(): void;
  /** playing → paused: congela y cancela el timer pendiente. */
  pausar(): void;
  /** paused → countdown → playing: re-muestra el chunk actual y sigue. */
  reanudar(): void;
  /** Tap de retroceso: chunk anterior. Conserva play/pause; sin countdown. */
  retroceder(): void;
  /** Hold de retroceso: vuelve al inicio. Conserva play/pause; sin countdown. */
  reiniciar(): void;
  /** Cambio de config en vivo: aplica desde el siguiente chunk, no detiene. */
  cambiarConfig(nueva: EngineConfig): void;
  /** Estado actual de la máquina. */
  estado(): EstadoScheduler;
  /** Progreso de lectura (posición actual y máxima alcanzada). */
  progreso(): ProgresoScheduler;
}
