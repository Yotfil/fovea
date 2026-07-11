// Aviso emitido por resolverConfig cuando una entrada o el resultado
// tuvieron que ajustarse para respetar los rangos (docs/02 §2.1, regla 2).

/**
 * - "entrada-clampeada": una entrada venía fuera de rango y se ajustó
 *   antes de resolver.
 * - "resolucion-ajustada": la variable resuelta violaba su rango; se
 *   clampeó y se recalculó la otra variable libre manteniendo el WPM
 *   objetivo exacto.
 * - "wpm-inalcanzable": ni recalculando se pudo respetar el WPM objetivo;
 *   la config quedó en el valor válido más cercano.
 */
export type WarningCode =
  | 'entrada-clampeada'
  | 'resolucion-ajustada'
  | 'wpm-inalcanzable';

export interface Warning {
  /** Identificador estable para tests y lógica de UI. */
  codigo: WarningCode;
  /** Texto en español listo para mostrar al usuario. */
  mensaje: string;
}
