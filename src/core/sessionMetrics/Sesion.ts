import type { Segmento } from './Segmento';

// Sesión registrada que se pasa al agregador (docs/02 §2.5). Reúne los
// segmentos cerrados y si la lectura llegó al final del texto (`completed`).

export interface Sesion {
  segments: Segmento[];
  completed: boolean;
}
