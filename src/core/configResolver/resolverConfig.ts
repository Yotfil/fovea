import {
  CHUNK_SIZE_MAX,
  CHUNK_SIZE_MIN,
  DURATION_MS_MAX,
  DURATION_MS_MIN,
  WPM_MAX,
  WPM_MIN,
} from '../constants';
import type { ConfigInput } from './ConfigInput';
import type { EngineConfig } from './EngineConfig';
import type { Warning } from './Warning';

// Resuelve la configuración del motor (docs/02 §2.1). Las tres variables
// están amarradas por WPM = chunkSize × 60000 / durationMs; el WPM objetivo
// es sagrado (es la métrica) y la duración es la variable flexible.

const MS_POR_MINUTO = 60000;

export function resolverConfig(input: ConfigInput): {
  config: EngineConfig;
  warnings: Warning[];
} {
  const warnings: Warning[] = [];
  const config =
    input.modo === 'manual'
      ? resolverManual(input, warnings)
      : resolverWpmObjetivo(input, warnings);
  return { config, warnings };
}

// Modo manual: el usuario fija chunkSize y durationMs; se calcula el WPM.
function resolverManual(input: ConfigInput, warnings: Warning[]): EngineConfig {
  const chunkSize = clampearChunkEntrada(input.chunkSize ?? CHUNK_SIZE_MIN, warnings);
  let durationMs = clampearDuracionEntrada(input.durationMs ?? DURATION_MS_MIN, warnings);

  const wpmCalculado = (chunkSize * MS_POR_MINUTO) / durationMs;
  const wpm = clamp(wpmCalculado, WPM_MIN, WPM_MAX);
  if (wpm !== wpmCalculado) {
    // El WPM resultante violaba su rango: se clampea y la duración (la
    // variable flexible) se recalcula para que la fórmula cierre.
    durationMs = (chunkSize * MS_POR_MINUTO) / wpm;
    warnings.push({
      codigo: 'resolucion-ajustada',
      mensaje: `Con ese grupo de palabras y esa duración el WPM daba ${wpmCalculado}, fuera del rango ${WPM_MIN}–${WPM_MAX}; quedó en ${wpm} WPM con duración de ${durationMs} ms.`,
    });
  }
  return { chunkSize, durationMs, wpm };
}

// Modo wpmObjetivo: el usuario fija targetWpm y un ancla; el motor resuelve
// la variable restante.
function resolverWpmObjetivo(input: ConfigInput, warnings: Warning[]): EngineConfig {
  const targetWpm = clampearWpmEntrada(input.targetWpm ?? WPM_MIN, warnings);

  if (input.anchor === 'duracion') {
    return resolverConChunkLibre(input.durationMs ?? DURATION_MS_MIN, targetWpm, warnings);
  }
  return resolverConDuracionLibre(input.chunkSize ?? CHUNK_SIZE_MIN, targetWpm, warnings);
}

// Anchor "chunk": el usuario fija el grupo de palabras; se resuelve la duración.
function resolverConDuracionLibre(
  chunkEntrada: number,
  targetWpm: number,
  warnings: Warning[],
): EngineConfig {
  const chunkAncla = clampearChunkEntrada(chunkEntrada, warnings);

  const durTeorica = (chunkAncla * MS_POR_MINUTO) / targetWpm;
  if (estaEnRangoDuracion(durTeorica)) {
    return { chunkSize: chunkAncla, durationMs: durTeorica, wpm: targetWpm };
  }

  // La duración resuelta viola su rango: se clampea y se recalcula el grupo
  // para respetar el WPM objetivo (regla 2 de docs/02 §2.1).
  const durClampeada = clamp(durTeorica, DURATION_MS_MIN, DURATION_MS_MAX);
  const chunkRecalculado = clamp(
    Math.round((targetWpm * durClampeada) / MS_POR_MINUTO),
    CHUNK_SIZE_MIN,
    CHUNK_SIZE_MAX,
  );
  const config = ajustarDuracionExacta(chunkRecalculado, targetWpm, warnings);
  if (config.wpm === targetWpm) {
    warnings.push({
      codigo: 'resolucion-ajustada',
      mensaje: `Con grupo de ${chunkAncla} la duración daba ${durTeorica} ms, fuera del rango ${DURATION_MS_MIN}–${DURATION_MS_MAX}; el grupo cambió a ${config.chunkSize} para mantener ${targetWpm} WPM.`,
    });
  }
  return config;
}

// Anchor "duracion": el usuario fija la duración; se resuelve el grupo de
// palabras. El chunk teórico casi nunca da entero: se redondea half-up y se
// micro-ajusta la duración para que el WPM quede exacto (regla 3).
function resolverConChunkLibre(
  durEntrada: number,
  targetWpm: number,
  warnings: Warning[],
): EngineConfig {
  const durAncla = clampearDuracionEntrada(durEntrada, warnings);

  const chunkRedondeado = Math.round((targetWpm * durAncla) / MS_POR_MINUTO);
  const chunkSize = clamp(chunkRedondeado, CHUNK_SIZE_MIN, CHUNK_SIZE_MAX);
  const config = ajustarDuracionExacta(chunkSize, targetWpm, warnings);
  if (chunkSize !== chunkRedondeado && config.wpm === targetWpm) {
    warnings.push({
      codigo: 'resolucion-ajustada',
      mensaje: `Con ${durAncla} ms el grupo daba ${chunkRedondeado} palabras, fuera del rango ${CHUNK_SIZE_MIN}–${CHUNK_SIZE_MAX}; quedó en ${config.chunkSize} y la duración se ajustó para mantener ${targetWpm} WPM.`,
    });
  }
  return config;
}

// Con el chunk ya fijado, calcula la duración exacta para el WPM objetivo.
// Si esa duración sale de rango, prueba el chunk que la corrige (el WPM
// objetivo es sagrado); solo si tampoco alcanza, clampea y devuelve el WPM
// válido más cercano con aviso (regla 2: "ajustar al valor válido más
// cercano").
function ajustarDuracionExacta(
  chunkSize: number,
  targetWpm: number,
  warnings: Warning[],
): EngineConfig {
  const durationMs = (chunkSize * MS_POR_MINUTO) / targetWpm;
  if (estaEnRangoDuracion(durationMs)) {
    return { chunkSize, durationMs, wpm: targetWpm };
  }

  // Duración corta ⇒ hace falta un grupo más grande; larga ⇒ más chico.
  // Se toma el entero mínimo/máximo que deja la duración dentro de rango.
  const chunkCorregido = clamp(
    durationMs < DURATION_MS_MIN
      ? Math.ceil((targetWpm * DURATION_MS_MIN) / MS_POR_MINUTO)
      : Math.floor((targetWpm * DURATION_MS_MAX) / MS_POR_MINUTO),
    CHUNK_SIZE_MIN,
    CHUNK_SIZE_MAX,
  );
  const durCorregida = (chunkCorregido * MS_POR_MINUTO) / targetWpm;
  if (estaEnRangoDuracion(durCorregida)) {
    return { chunkSize: chunkCorregido, durationMs: durCorregida, wpm: targetWpm };
  }

  // Con los rangos actuales de constants.ts este punto es inalcanzable
  // (todo WPM de 60 a 1000 tiene solución exacta); queda como defensa por
  // si los rangos se recalibran.
  const durClampeada = clamp(durCorregida, DURATION_MS_MIN, DURATION_MS_MAX);
  const wpm = (chunkCorregido * MS_POR_MINUTO) / durClampeada;
  warnings.push({
    codigo: 'wpm-inalcanzable',
    mensaje: `No se pudo alcanzar ${targetWpm} WPM dentro de los rangos permitidos; la configuración más cercana queda en ${wpm} WPM.`,
  });
  return { chunkSize: chunkCorregido, durationMs: durClampeada, wpm };
}

function clamp(valor: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, valor));
}

function estaEnRangoDuracion(durationMs: number): boolean {
  return durationMs >= DURATION_MS_MIN && durationMs <= DURATION_MS_MAX;
}

// Clamps de entrada (regla 1: toda entrada se clampea antes de resolver).
// El redondeo del chunk a entero es normalización, no amerita aviso.

function clampearChunkEntrada(valor: number, warnings: Warning[]): number {
  const entero = Math.round(valor);
  const clampeado = clamp(entero, CHUNK_SIZE_MIN, CHUNK_SIZE_MAX);
  if (clampeado !== entero) {
    warnings.push({
      codigo: 'entrada-clampeada',
      mensaje: `El grupo de palabras se ajustó de ${valor} a ${clampeado} (rango: ${CHUNK_SIZE_MIN}–${CHUNK_SIZE_MAX}).`,
    });
  }
  return clampeado;
}

function clampearDuracionEntrada(valor: number, warnings: Warning[]): number {
  const clampeado = clamp(valor, DURATION_MS_MIN, DURATION_MS_MAX);
  if (clampeado !== valor) {
    warnings.push({
      codigo: 'entrada-clampeada',
      mensaje: `La duración se ajustó de ${valor} ms a ${clampeado} ms (rango: ${DURATION_MS_MIN}–${DURATION_MS_MAX} ms).`,
    });
  }
  return clampeado;
}

function clampearWpmEntrada(valor: number, warnings: Warning[]): number {
  const clampeado = clamp(valor, WPM_MIN, WPM_MAX);
  if (clampeado !== valor) {
    warnings.push({
      codigo: 'entrada-clampeada',
      mensaje: `El WPM objetivo se ajustó de ${valor} a ${clampeado} (rango: ${WPM_MIN}–${WPM_MAX}).`,
    });
  }
  return clampeado;
}
