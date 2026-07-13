import { describe, expect, it } from 'vitest';

import type { EngineConfig } from '../configResolver';
import { calcularMetricas } from './calcularMetricas';
import type { Segmento } from './Segmento';

// Config de relleno: el agregador no la usa para el cálculo (solo la guarda
// como snapshot del segmento), así que cualquier config válida sirve.
const CONFIG: EngineConfig = { chunkSize: 1, durationMs: 200, wpm: 300 };

function segmento(palabrasNetas: number, tiempoActivoMs: number): Segmento {
  return { configSnapshot: CONFIG, palabrasNetas, tiempoActivoMs };
}

describe('calcularMetricas (docs/02 §2.5, casos M1–M7)', () => {
  it('M1: 300 palabras en 60s activos → effectiveWpm=300 y válida', () => {
    const resultado = calcularMetricas({
      segments: [segmento(300, 60000)],
      completed: true,
    });

    expect(resultado.effectiveWpm).toBe(300);
    expect(resultado.palabrasNetasTotales).toBe(300);
    expect(resultado.tiempoActivoTotalMs).toBe(60000);
    expect(resultado.valida).toBe(true);
    expect(resultado.completed).toBe(true);
  });

  it('M2: dos segmentos → effectiveWpm es el promedio ponderado por tiempo (≈285.7)', () => {
    // seg1: 200 palabras a 250 wpm = 48000 ms; seg2: 100 a 400 wpm = 15000 ms.
    const resultado = calcularMetricas({
      segments: [segmento(200, 48000), segmento(100, 15000)],
      completed: true,
    });

    expect(resultado.palabrasNetasTotales).toBe(300);
    expect(resultado.tiempoActivoTotalMs).toBe(63000);
    expect(resultado.effectiveWpm).toBeCloseTo(285.714, 3);
  });

  it('M3: palabrasNetas usa la posición máxima; los chunks releídos no se duplican', () => {
    // El scheduler ya entrega palabrasMaximas (posición máxima), no la suma de
    // lo releído: aquí el segmento reporta 10 aunque se releyeran 2 chunks.
    const resultado = calcularMetricas({
      segments: [segmento(10, 60000)],
      completed: false,
    });

    expect(resultado.palabrasNetasTotales).toBe(10);
  });

  it('M4: 59s y 500 palabras → inválida (no cumple el tiempo)', () => {
    const resultado = calcularMetricas({
      segments: [segmento(500, 59000)],
      completed: true,
    });

    expect(resultado.valida).toBe(false);
  });

  it('M5: 90s y 150 palabras → inválida (no cumple las palabras)', () => {
    const resultado = calcularMetricas({
      segments: [segmento(150, 90000)],
      completed: true,
    });

    expect(resultado.valida).toBe(false);
  });

  it('M6: 61s y 201 palabras, abandonada → válida con completed=false', () => {
    const resultado = calcularMetricas({
      segments: [segmento(201, 61000)],
      completed: false,
    });

    expect(resultado.valida).toBe(true);
    expect(resultado.completed).toBe(false);
  });

  it('M7: la pausa a mitad no cuenta; el tiempo activo excluye los 5 min pausados', () => {
    // El agregador solo suma tiempoActivoMs de los segmentos: la pausa (300000 ms)
    // nunca entra en tiempoActivoMs, así que no infla el total ni baja el WPM.
    const resultado = calcularMetricas({
      segments: [segmento(150, 30000), segmento(150, 30000)],
      completed: true,
    });

    expect(resultado.tiempoActivoTotalMs).toBe(60000);
    expect(resultado.effectiveWpm).toBe(300);
    expect(resultado.valida).toBe(true);
  });
});

describe('calcularMetricas — límites de validez', () => {
  it('acepta el límite exacto: 60000 ms y 200 palabras', () => {
    const resultado = calcularMetricas({
      segments: [segmento(200, 60000)],
      completed: true,
    });

    expect(resultado.valida).toBe(true);
  });

  it('una sesión sin segmentos es inválida y no divide por cero', () => {
    const resultado = calcularMetricas({ segments: [], completed: false });

    expect(resultado.palabrasNetasTotales).toBe(0);
    expect(resultado.tiempoActivoTotalMs).toBe(0);
    expect(resultado.effectiveWpm).toBe(0);
    expect(resultado.valida).toBe(false);
  });
});
