import type { Chunk } from '../tokenizer';
import type { EstadoScheduler } from './Scheduler';

// Eventos que emite el scheduler (docs/02 §2.4). La UI se suscribe pasando
// estos callbacks al crear el scheduler; el scheduler nunca toca el DOM.

export interface SchedulerCallbacks {
  /** `showChunk` de la spec: muestra el chunk durante `duracionMs`. */
  onMostrarChunk(chunk: Chunk, duracionMs: number): void;
  /** Paso de la cuenta regresiva (3, 2, 1) al iniciar y al reanudar. */
  onCuentaRegresiva(paso: number): void;
  /** Transición de la máquina de estados. */
  onCambioEstado(estado: EstadoScheduler): void;
  /** La reproducción llegó al final del texto. */
  onFin(): void;
  /** Señal de cierre de segmento de métricas (módulo 8); aquí solo se emite. */
  onCerrarSegmento?(): void;
}
