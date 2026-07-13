import type { EngineConfig } from '../configResolver';

// Tramo de lectura con config constante (docs/02 §2.5). Cada cambio de config
// en vivo cierra un segmento (señal `onCerrarSegmento` del scheduler).
// `palabrasNetas` es el avance neto por posición máxima (no cuenta lo releído);
// `tiempoActivoMs` excluye pausas y cuentas regresivas (lo mide el scheduler).

export interface Segmento {
  configSnapshot: EngineConfig;
  palabrasNetas: number;
  tiempoActivoMs: number;
}
