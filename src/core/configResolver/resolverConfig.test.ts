import { describe, expect, it } from 'vitest';

import { resolverConfig } from './resolverConfig';

// Casos C1–C10 de docs/02 §2.1 (contrato) más casos adicionales de
// cobertura para las rutas de ajuste que la tabla no ejercita.

describe('resolverConfig — modo manual', () => {
  it('C1: chunk=2, dur=400 → wpm=300, sin warnings', () => {
    const { config, warnings } = resolverConfig({
      modo: 'manual',
      chunkSize: 2,
      durationMs: 400,
    });
    expect(config).toEqual({ chunkSize: 2, durationMs: 400, wpm: 300 });
    expect(warnings).toEqual([]);
  });

  it('C2: chunk=1, dur=400 → wpm=150', () => {
    const { config, warnings } = resolverConfig({
      modo: 'manual',
      chunkSize: 1,
      durationMs: 400,
    });
    expect(config).toEqual({ chunkSize: 1, durationMs: 400, wpm: 150 });
    expect(warnings).toEqual([]);
  });

  it('C3: chunk=3, dur=400 → wpm=450', () => {
    const { config, warnings } = resolverConfig({
      modo: 'manual',
      chunkSize: 3,
      durationMs: 400,
    });
    expect(config).toEqual({ chunkSize: 3, durationMs: 400, wpm: 450 });
    expect(warnings).toEqual([]);
  });

  it('C8: chunk=50 (fuera de rango) se clampea a 5 antes de resolver, con warning', () => {
    const { config, warnings } = resolverConfig({
      modo: 'manual',
      chunkSize: 50,
      durationMs: 400,
    });
    expect(config).toEqual({ chunkSize: 5, durationMs: 400, wpm: 750 });
    expect(warnings.map((w) => w.codigo)).toEqual(['entrada-clampeada']);
  });

  it('adicional: wpm resultante fuera de rango → se clampea y la duración se recalcula', () => {
    // chunk=1, dur=2000 daría wpm=30 (< 60): wpm se clampea a 60 y la
    // duración (la variable flexible) baja a 1000 para que la fórmula cierre.
    const { config, warnings } = resolverConfig({
      modo: 'manual',
      chunkSize: 1,
      durationMs: 2000,
    });
    expect(config).toEqual({ chunkSize: 1, durationMs: 1000, wpm: 60 });
    expect(warnings.map((w) => w.codigo)).toEqual(['resolucion-ajustada']);
  });
});

describe('resolverConfig — modo wpmObjetivo, anchor "chunk"', () => {
  it('C4: wpm=300, chunk=1 → dur=200', () => {
    const { config, warnings } = resolverConfig({
      modo: 'wpmObjetivo',
      targetWpm: 300,
      anchor: 'chunk',
      chunkSize: 1,
    });
    expect(config).toEqual({ chunkSize: 1, durationMs: 200, wpm: 300 });
    expect(warnings).toEqual([]);
  });

  it('C7: wpm=1000, chunk=1 → dur teórica 60 se clampea a 100; recalcula chunk=2, dur=120, wpm=1000 exacto, warning', () => {
    const { config, warnings } = resolverConfig({
      modo: 'wpmObjetivo',
      targetWpm: 1000,
      anchor: 'chunk',
      chunkSize: 1,
    });
    expect(config).toEqual({ chunkSize: 2, durationMs: 120, wpm: 1000 });
    expect(warnings.map((w) => w.codigo)).toEqual(['resolucion-ajustada']);
  });

  it('C9: wpm=30 (fuera de rango) se clampea a 60, con warning', () => {
    const { config, warnings } = resolverConfig({
      modo: 'wpmObjetivo',
      targetWpm: 30,
      anchor: 'chunk',
      chunkSize: 1,
    });
    expect(config).toEqual({ chunkSize: 1, durationMs: 1000, wpm: 60 });
    expect(warnings.map((w) => w.codigo)).toEqual(['entrada-clampeada']);
  });

  it('C10: wpm=60, chunk=5 → dur teórica 5000 se clampea a 2000; recalcula chunk=2, wpm=60 exacto, warning', () => {
    const { config, warnings } = resolverConfig({
      modo: 'wpmObjetivo',
      targetWpm: 60,
      anchor: 'chunk',
      chunkSize: 5,
    });
    expect(config).toEqual({ chunkSize: 2, durationMs: 2000, wpm: 60 });
    expect(warnings.map((w) => w.codigo)).toEqual(['resolucion-ajustada']);
  });

  it('adicional: wpm=650, chunk=1 → el chunk recalculado (1) no alcanza; sube a 2 y el WPM queda exacto', () => {
    // dur teórica 92.3 < 100; con dur=100 el chunk redondeado sigue siendo 1
    // (dur exacta 92.3, fuera de rango), pero chunk=2 sí alcanza 650 WPM.
    const { config, warnings } = resolverConfig({
      modo: 'wpmObjetivo',
      targetWpm: 650,
      anchor: 'chunk',
      chunkSize: 1,
    });
    expect(config).toEqual({ chunkSize: 2, durationMs: 120000 / 650, wpm: 650 });
    expect(warnings.map((w) => w.codigo)).toEqual(['resolucion-ajustada']);
  });

  it('adicional: wpm=75, chunk=5 → el chunk recalculado (3) se pasa; baja a 2 y el WPM queda exacto', () => {
    // dur teórica 4000 > 2000; el chunk redondeado 2.5→3 exige dur=2400
    // (fuera de rango), pero chunk=2 con dur=1600 da 75 WPM exacto.
    const { config, warnings } = resolverConfig({
      modo: 'wpmObjetivo',
      targetWpm: 75,
      anchor: 'chunk',
      chunkSize: 5,
    });
    expect(config).toEqual({ chunkSize: 2, durationMs: 1600, wpm: 75 });
    expect(warnings.map((w) => w.codigo)).toEqual(['resolucion-ajustada']);
  });
});

describe('resolverConfig — modo wpmObjetivo, anchor "duracion"', () => {
  it('C5: wpm=300, dur=400 → chunk=2', () => {
    const { config, warnings } = resolverConfig({
      modo: 'wpmObjetivo',
      targetWpm: 300,
      anchor: 'duracion',
      durationMs: 400,
    });
    expect(config).toEqual({ chunkSize: 2, durationMs: 400, wpm: 300 });
    expect(warnings).toEqual([]);
  });

  it('C6: wpm=300, dur=500 → chunk teórico 2.5 redondea half-up a 3; dur micro-ajustada a 600, wpm=300 exacto', () => {
    const { config, warnings } = resolverConfig({
      modo: 'wpmObjetivo',
      targetWpm: 300,
      anchor: 'duracion',
      durationMs: 500,
    });
    expect(config).toEqual({ chunkSize: 3, durationMs: 600, wpm: 300 });
    expect(warnings).toEqual([]);
  });
});
