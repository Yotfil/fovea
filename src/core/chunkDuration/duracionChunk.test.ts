import { describe, expect, it } from 'vitest';

import type { Chunk } from '../tokenizer';
import { duracionChunk } from './duracionChunk';

// Casos P1–P6 de docs/02 §2.3 (contrato, base 400ms, N=1) más casos
// adicionales de cobertura para las ramas que la tabla no ejercita.

/** Chunk de un solo token (N=1), sin salto de párrafo salvo indicación. */
function chunkDe(token: string, endOfParagraph = false): Chunk {
  return { tokens: [token], endOfParagraph };
}

describe('duracionChunk — casos de la spec (base 400ms, N=1)', () => {
  it('P1: "casa" → 400 (sin multiplicador)', () => {
    expect(duracionChunk(chunkDe('casa'), 400)).toBe(400);
  });

  it('P2: "casa," → 600 (×1.5 pausa menor)', () => {
    expect(duracionChunk(chunkDe('casa,'), 400)).toBe(600);
  });

  it('P3: "casa." → 800 (×2.0 fin de frase)', () => {
    expect(duracionChunk(chunkDe('casa.'), 400)).toBe(800);
  });

  it('P4: "casa." + endOfParagraph → 1000 (×2.5 sustituye a la de punto)', () => {
    expect(duracionChunk(chunkDe('casa.', true), 400)).toBe(1000);
  });

  it('P5: "extraordinariamente" (19 chars) → 520 (×1.3 palabra larga)', () => {
    expect(duracionChunk(chunkDe('extraordinariamente'), 400)).toBe(520);
  });

  it('P6: "extraordinariamente," → 780 (×1.5 × 1.3, acumulables)', () => {
    // 400 × 1.5 × 1.3 = 780 en los reales; en IEEE754 el producto de los
    // multiplicadores arrastra un residuo (780.0000000000001). No redondeamos
    // la duración (decisión del módulo): la aserción tolera ese residuo.
    expect(duracionChunk(chunkDe('extraordinariamente,'), 400)).toBeCloseTo(
      780,
      6,
    );
  });
});

describe('duracionChunk — variantes de puntuación (pausa menor ×1.5)', () => {
  it('termina en ";" → ×1.5', () => {
    expect(duracionChunk(chunkDe('casa;'), 400)).toBe(600);
  });

  it('termina en ":" → ×1.5', () => {
    expect(duracionChunk(chunkDe('casa:'), 400)).toBe(600);
  });
});

describe('duracionChunk — variantes de fin de frase (×2.0)', () => {
  it('termina en "?" → ×2.0', () => {
    expect(duracionChunk(chunkDe('¿casa?'), 400)).toBe(800);
  });

  it('termina en "!" → ×2.0', () => {
    expect(duracionChunk(chunkDe('¡casa!'), 400)).toBe(800);
  });

  it('termina en "…" → ×2.0', () => {
    expect(duracionChunk(chunkDe('casa…'), 400)).toBe(800);
  });
});

describe('duracionChunk — el bonus de palabra larga solo aplica con chunkSize=1', () => {
  it('palabra larga sola (N=1) → ×1.3', () => {
    expect(duracionChunk(chunkDe('extraordinariamente'), 400)).toBe(520);
  });

  it('palabra larga en un chunk de varios tokens → sin bonus', () => {
    const chunk: Chunk = {
      tokens: ['una', 'extraordinariamente', 'larga'],
      endOfParagraph: false,
    };
    expect(duracionChunk(chunk, 400)).toBe(400);
  });

  it('palabra de exactamente 12 chars (no > 12) → sin bonus', () => {
    expect(duracionChunk(chunkDe('abcdefghijkl'), 400)).toBe(400);
  });

  it('fin de frase + palabra larga (N=1) → ×2.0 × 1.3 = 1040', () => {
    expect(duracionChunk(chunkDe('extraordinariamente.'), 400)).toBe(1040);
  });
});

describe('duracionChunk — endOfParagraph domina', () => {
  it('endOfParagraph sobre token con coma → ×2.5, no combina con ×1.5', () => {
    expect(duracionChunk(chunkDe('casa,', true), 400)).toBe(1000);
  });

  it('endOfParagraph + palabra larga (N=1) → ×2.5 × 1.3 = 1300', () => {
    expect(duracionChunk(chunkDe('extraordinariamente', true), 400)).toBe(1300);
  });
});

describe('duracionChunk — la duración base fraccionaria pasa sin redondear', () => {
  it('base fraccionaria × multiplicador → resultado exacto', () => {
    expect(duracionChunk(chunkDe('casa,'), 133.33)).toBeCloseTo(199.995, 5);
  });
});
