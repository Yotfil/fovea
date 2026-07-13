import type { Chunk } from './Chunk';

// Tokenizador de docs/02 §2.2: parte el texto en chunks de hasta `chunkSize`
// palabras que nunca cruzan un final de frase, y marca los saltos de párrafo.

// Signos que terminan una frase (evaluados en el último token del chunk).
const FINALES_DE_FRASE = ['.', '?', '!', '…'];

// Cierres que pueden ir después del signo de fin de frase (comillas,
// paréntesis): «Hola.» sigue cerrando frase aunque termine en ».
const CIERRES_ENVOLVENTES = ['»', '"', ')'];

/** ¿El token cierra una frase, tolerando comillas/paréntesis de cierre? */
function terminaFrase(token: string): boolean {
  let fin = token;
  while (fin.length > 0 && CIERRES_ENVOLVENTES.includes(fin[fin.length - 1])) {
    fin = fin.slice(0, -1);
  }
  return fin.length > 0 && FINALES_DE_FRASE.includes(fin[fin.length - 1]);
}

/** Agrupa los tokens de un párrafo en chunks de hasta `chunkSize` palabras. */
function agruparEnChunks(tokens: string[], chunkSize: number): string[][] {
  const chunks: string[][] = [];
  let actual: string[] = [];
  for (const token of tokens) {
    actual.push(token);
    if (actual.length === chunkSize || terminaFrase(token)) {
      chunks.push(actual);
      actual = [];
    }
  }
  if (actual.length > 0) {
    chunks.push(actual);
  }
  return chunks;
}

export function tokenizar(texto: string, chunkSize: number): Chunk[] {
  // Cada párrafo (separado por línea en blanco) se tokeniza por su cuenta;
  // los párrafos vacíos se descartan.
  const parrafos = texto
    .split(/\n\s*\n/)
    .map((parrafo) => parrafo.split(/\s+/).filter((token) => token.length > 0))
    .filter((tokens) => tokens.length > 0);

  const resultado: Chunk[] = [];
  parrafos.forEach((tokens, indiceParrafo) => {
    const chunks = agruparEnChunks(tokens, chunkSize).map((tokensChunk) => ({
      tokens: tokensChunk,
      endOfParagraph: false,
    }));
    // El último párrafo no lleva marca: no hay salto de párrafo tras él.
    if (indiceParrafo < parrafos.length - 1) {
      chunks[chunks.length - 1].endOfParagraph = true;
    }
    resultado.push(...chunks);
  });
  return resultado;
}
