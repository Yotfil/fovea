// Configuración resuelta del motor: siempre válida (dentro de los rangos
// de core/constants.ts) y coherente con WPM = chunkSize × 60000 / durationMs.

export interface EngineConfig {
  chunkSize: number;
  durationMs: number;
  wpm: number;
}
