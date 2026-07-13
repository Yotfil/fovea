import {
  SESION_VALIDA_MS_MIN,
  SESION_VALIDA_PALABRAS_MIN,
} from '../constants';
import type { ResultadoSesion } from './ResultadoSesion';
import type { Sesion } from './Sesion';

const MS_POR_MINUTO = 60000;

/**
 * Agrega los segmentos de una sesión en sus métricas finales (docs/02 §2.5).
 * Función pura: el tiempo activo por segmento (sin pausas ni cuentas
 * regresivas) y las palabras netas (posición máxima, sin doble conteo) ya
 * vienen medidos por el scheduler.
 *
 * El WPM efectivo = palabras netas totales ÷ tiempo activo total (en minutos),
 * equivalente al promedio ponderado por tiempo de los segmentos. No se
 * redondea: la exactitud manda (igual que configResolver y chunkDuration).
 */
export function calcularMetricas(sesion: Sesion): ResultadoSesion {
  const palabrasNetasTotales = sesion.segments.reduce(
    (suma, segmento) => suma + segmento.palabrasNetas,
    0,
  );
  const tiempoActivoTotalMs = sesion.segments.reduce(
    (suma, segmento) => suma + segmento.tiempoActivoMs,
    0,
  );

  const effectiveWpm =
    tiempoActivoTotalMs === 0
      ? 0
      : (palabrasNetasTotales * MS_POR_MINUTO) / tiempoActivoTotalMs;

  const valida =
    tiempoActivoTotalMs >= SESION_VALIDA_MS_MIN &&
    palabrasNetasTotales >= SESION_VALIDA_PALABRAS_MIN;

  return {
    effectiveWpm,
    palabrasNetasTotales,
    tiempoActivoTotalMs,
    valida,
    completed: sesion.completed,
  };
}
