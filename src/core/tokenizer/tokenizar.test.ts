import { describe, expect, it } from 'vitest';

import { tokenizar } from './tokenizar';

// Casos T1–T7 de docs/02 §2.2 (contrato) más casos adicionales de
// cobertura para las rutas que la tabla no ejercita. N=3 salvo indicación.

describe('tokenizar — casos de la spec', () => {
  it('T1: agrupa de a 3 y el chunk final puede ser más corto', () => {
    expect(tokenizar('El zorro marrón salta sobre el perro', 3)).toEqual([
      { tokens: ['El', 'zorro', 'marrón'], endOfParagraph: false },
      { tokens: ['salta', 'sobre', 'el'], endOfParagraph: false },
      { tokens: ['perro'], endOfParagraph: false },
    ]);
  });

  it('T2: el punto corta el chunk aunque no se llegue a N', () => {
    expect(tokenizar('Hola. Qué tal estás hoy', 3)).toEqual([
      { tokens: ['Hola.'], endOfParagraph: false },
      { tokens: ['Qué', 'tal', 'estás'], endOfParagraph: false },
      { tokens: ['hoy'], endOfParagraph: false },
    ]);
  });

  it('T3: el salto de párrafo marca endOfParagraph en el último chunk del párrafo', () => {
    expect(tokenizar('Fin de párrafo.\n\nNuevo párrafo aquí', 3)).toEqual([
      { tokens: ['Fin', 'de', 'párrafo.'], endOfParagraph: true },
      { tokens: ['Nuevo', 'párrafo', 'aquí'], endOfParagraph: false },
    ]);
  });

  it('T4: cierre de frase con N=2 en un solo chunk', () => {
    expect(tokenizar('¿Vienes?', 2)).toEqual([
      { tokens: ['¿Vienes?'], endOfParagraph: false },
    ]);
  });

  it('T5: texto vacío → lista vacía', () => {
    expect(tokenizar('', 3)).toEqual([]);
  });

  it('T6: la palabra con guion interno cuenta como una', () => {
    expect(tokenizar('socio-económico es complejo', 2)).toEqual([
      { tokens: ['socio-económico', 'es'], endOfParagraph: false },
      { tokens: ['complejo'], endOfParagraph: false },
    ]);
  });

  it('T7: el punto cierra frase aun con comilla de cierre después', () => {
    expect(tokenizar('«Hola.» Dijo adiós', 3)).toEqual([
      { tokens: ['«Hola.»'], endOfParagraph: false },
      { tokens: ['Dijo', 'adiós'], endOfParagraph: false },
    ]);
  });
});

describe('tokenizar — cobertura adicional', () => {
  it('solo espacios en blanco → lista vacía', () => {
    expect(tokenizar('   \t  \n  ', 3)).toEqual([]);
  });

  it('colapsa espacios múltiples y saltos de línea simples dentro del párrafo', () => {
    expect(tokenizar('uno   dos\ntres', 3)).toEqual([
      { tokens: ['uno', 'dos', 'tres'], endOfParagraph: false },
    ]);
  });

  it('cierra frase con ! y con ) después del signo', () => {
    expect(tokenizar('(¡Vaya!) sigue aquí', 3)).toEqual([
      { tokens: ['(¡Vaya!)'], endOfParagraph: false },
      { tokens: ['sigue', 'aquí'], endOfParagraph: false },
    ]);
  });

  it('tres o más saltos de línea = un solo salto de párrafo', () => {
    expect(tokenizar('uno\n\n\n\ndos', 3)).toEqual([
      { tokens: ['uno'], endOfParagraph: true },
      { tokens: ['dos'], endOfParagraph: false },
    ]);
  });

  it('párrafo final vacío no genera marca colgante', () => {
    expect(tokenizar('uno dos\n\n', 3)).toEqual([
      { tokens: ['uno', 'dos'], endOfParagraph: false },
    ]);
  });

  it('el puntos suspensivos … corta la frase', () => {
    expect(tokenizar('Espera… ya voy', 3)).toEqual([
      { tokens: ['Espera…'], endOfParagraph: false },
      { tokens: ['ya', 'voy'], endOfParagraph: false },
    ]);
  });

  it('chunkSize=1: un token por chunk', () => {
    expect(tokenizar('uno dos tres', 1)).toEqual([
      { tokens: ['uno'], endOfParagraph: false },
      { tokens: ['dos'], endOfParagraph: false },
      { tokens: ['tres'], endOfParagraph: false },
    ]);
  });
});
