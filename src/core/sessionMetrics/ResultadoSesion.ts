// Métricas agregadas de una sesión (docs/02 §2.5). `effectiveWpm` es el WPM
// efectivo (palabras netas totales ÷ tiempo activo total, en minutos), sin
// redondear. `valida` es true solo si se cumplen AMBOS umbrales de §2.5.

export interface ResultadoSesion {
  effectiveWpm: number;
  palabrasNetasTotales: number;
  tiempoActivoTotalMs: number;
  valida: boolean;
  completed: boolean;
}
