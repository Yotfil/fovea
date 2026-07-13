import { describe, expect, it } from 'vitest';

import {
  CHUNK_SIZE_MAX,
  CHUNK_SIZE_MIN,
  DURATION_MS_MAX,
  DURATION_MS_MIN,
  MULTIPLICADOR_FIN_DE_FRASE,
  MULTIPLICADOR_FIN_DE_PARRAFO,
  MULTIPLICADOR_PALABRA_LARGA,
  MULTIPLICADOR_PAUSA_MENOR,
  SESION_VALIDA_MS_MIN,
  SESION_VALIDA_PALABRAS_MIN,
  UMBRAL_PALABRA_LARGA,
  WPM_MAX,
  WPM_MIN,
} from './constants';

describe('rangos duros (docs/02 §2.1)', () => {
  it('chunkSize va de 1 a 5 palabras', () => {
    expect(CHUNK_SIZE_MIN).toBe(1);
    expect(CHUNK_SIZE_MAX).toBe(5);
  });

  it('durationMs va de 100 a 2000 ms', () => {
    expect(DURATION_MS_MIN).toBe(100);
    expect(DURATION_MS_MAX).toBe(2000);
  });

  it('wpm va de 60 a 1000', () => {
    expect(WPM_MIN).toBe(60);
    expect(WPM_MAX).toBe(1000);
  });

  it('cada rango tiene mínimo menor que su máximo', () => {
    expect(CHUNK_SIZE_MIN).toBeLessThan(CHUNK_SIZE_MAX);
    expect(DURATION_MS_MIN).toBeLessThan(DURATION_MS_MAX);
    expect(WPM_MIN).toBeLessThan(WPM_MAX);
  });

  it('los rangos son coherentes con la fórmula WPM = chunkSize × 60000 / durationMs', () => {
    const wpmMasLento = (CHUNK_SIZE_MIN * 60000) / DURATION_MS_MAX;
    const wpmMasRapido = (CHUNK_SIZE_MAX * 60000) / DURATION_MS_MIN;
    expect(wpmMasLento).toBeLessThanOrEqual(WPM_MIN);
    expect(wpmMasRapido).toBeGreaterThanOrEqual(WPM_MAX);
  });
});

describe('multiplicadores de pausa (docs/02 §2.3)', () => {
  it('pausa menor (, ; :) es ×1.5', () => {
    expect(MULTIPLICADOR_PAUSA_MENOR).toBe(1.5);
  });

  it('fin de frase (. ? ! …) es ×2.0', () => {
    expect(MULTIPLICADOR_FIN_DE_FRASE).toBe(2.0);
  });

  it('fin de párrafo es ×2.5', () => {
    expect(MULTIPLICADOR_FIN_DE_PARRAFO).toBe(2.5);
  });

  it('palabra larga es ×1.3 con umbral de 12 caracteres', () => {
    expect(MULTIPLICADOR_PALABRA_LARGA).toBe(1.3);
    expect(UMBRAL_PALABRA_LARGA).toBe(12);
  });

  it('todo multiplicador alarga la duración (mayor que 1)', () => {
    expect(MULTIPLICADOR_PAUSA_MENOR).toBeGreaterThan(1);
    expect(MULTIPLICADOR_FIN_DE_FRASE).toBeGreaterThan(1);
    expect(MULTIPLICADOR_FIN_DE_PARRAFO).toBeGreaterThan(1);
    expect(MULTIPLICADOR_PALABRA_LARGA).toBeGreaterThan(1);
  });

  it('las pausas escalan con la jerarquía: menor < fin de frase < fin de párrafo', () => {
    expect(MULTIPLICADOR_PAUSA_MENOR).toBeLessThan(MULTIPLICADOR_FIN_DE_FRASE);
    expect(MULTIPLICADOR_FIN_DE_FRASE).toBeLessThan(MULTIPLICADOR_FIN_DE_PARRAFO);
  });
});

describe('umbrales de sesión válida (docs/02 §2.5)', () => {
  it('exige al menos 60 s de tiempo activo', () => {
    expect(SESION_VALIDA_MS_MIN).toBe(60000);
  });

  it('exige al menos 200 palabras netas', () => {
    expect(SESION_VALIDA_PALABRAS_MIN).toBe(200);
  });
});
