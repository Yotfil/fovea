import {
  MULTIPLICADOR_FIN_DE_FRASE,
  MULTIPLICADOR_FIN_DE_PARRAFO,
  MULTIPLICADOR_PALABRA_LARGA,
  MULTIPLICADOR_PAUSA_MENOR,
  UMBRAL_PALABRA_LARGA,
} from '../constants';
import type { Chunk } from '../tokenizer';

// Duración real de un chunk (docs/02 §2.3): la duración base del config
// alargada por los multiplicadores de pausa, evaluados sobre el último token.
// No altera el WPM nominal; sí el efectivo que guarda la sesión.

// Signos evaluados al final del último token. Los de fin de frase incluyen los
// cierres envolventes (comillas/paréntesis) que pueden ir tras el signo.
const FINALES_DE_FRASE = ['.', '?', '!', '…'];
const PAUSAS_MENORES = [',', ';', ':'];
const CIERRES_ENVOLVENTES = ['»', '"', ')'];

/** Último carácter significativo del token, ignorando cierres envolventes. */
function signoFinal(token: string): string {
  let fin = token;
  while (fin.length > 0 && CIERRES_ENVOLVENTES.includes(fin[fin.length - 1])) {
    fin = fin.slice(0, -1);
  }
  return fin.length > 0 ? fin[fin.length - 1] : '';
}

/**
 * Multiplicador de pausa del chunk: los saltos de párrafo y la puntuación de
 * fin de frase/pausa son excluyentes entre sí (gana el más fuerte). El bonus
 * por palabra larga sí se acumula sobre ellos.
 */
export function duracionChunk(chunk: Chunk, duracionBaseMs: number): number {
  const ultimoToken = chunk.tokens[chunk.tokens.length - 1];
  const signo = signoFinal(ultimoToken);

  let multiplicador: number;
  if (chunk.endOfParagraph) {
    multiplicador = MULTIPLICADOR_FIN_DE_PARRAFO;
  } else if (FINALES_DE_FRASE.includes(signo)) {
    multiplicador = MULTIPLICADOR_FIN_DE_FRASE;
  } else if (PAUSAS_MENORES.includes(signo)) {
    multiplicador = MULTIPLICADOR_PAUSA_MENOR;
  } else {
    multiplicador = 1;
  }

  const esPalabraLarga =
    chunk.tokens.length === 1 && ultimoToken.length > UMBRAL_PALABRA_LARGA;
  if (esPalabraLarga) {
    multiplicador *= MULTIPLICADOR_PALABRA_LARGA;
  }

  return duracionBaseMs * multiplicador;
}
