import { duracionChunk } from '../chunkDuration';
import type { EngineConfig } from '../configResolver';
import {
  DURACION_CUENTA_REGRESIVA_MS,
  PASOS_CUENTA_REGRESIVA,
} from '../constants';
import type { Chunk } from '../tokenizer';
import { tokenizar } from '../tokenizer';
import type { Clock } from './Clock';
import type {
  EstadoScheduler,
  ProgresoScheduler,
  Scheduler,
} from './Scheduler';
import type { SchedulerCallbacks } from './SchedulerCallbacks';

// Scheduler del motor RSVP (docs/02 §2.4). Máquina de estados que agenda cada
// chunk contra el puerto Clock, corrigiendo drift contra tiempo absoluto. El
// estado del motor vive aquí; la UI solo obedece los eventos de callbacks.

export function crearScheduler(
  texto: string,
  config: EngineConfig,
  clock: Clock,
  callbacks: SchedulerCallbacks,
): Scheduler {
  let estado: EstadoScheduler = 'idle';
  let chunks = tokenizar(texto, config.chunkSize);
  let indiceActual = 0;
  let palabrasMaximas = 0;
  // Timer pendiente del avance al siguiente chunk (o de la cuenta regresiva).
  let timerId: number | null = null;
  // Tiempo absoluto esperado en que se mostró el chunk actual (base del drift).
  let tiempoObjetivoActual = 0;
  // Re-tokenización que espera al fin del chunk actual (cambio de chunkSize).
  let reconfigPendiente: { chunks: Chunk[]; indiceReanudar: number } | null =
    null;

  function emitirEstado(nuevo: EstadoScheduler): void {
    estado = nuevo;
    callbacks.onCambioEstado(nuevo);
  }

  function duracionDe(indice: number): number {
    return duracionChunk(chunks[indice], config.durationMs);
  }

  /** Palabras acumuladas hasta el chunk `indice` (inclusive). */
  function palabrasHasta(indice: number): number {
    let total = 0;
    for (let k = 0; k <= indice && k < chunks.length; k += 1) {
      total += chunks[k].tokens.length;
    }
    return total;
  }

  function cancelarTimer(): void {
    if (timerId !== null) {
      clock.cancelar(timerId);
      timerId = null;
    }
  }

  function mostrarChunkActual(): void {
    callbacks.onMostrarChunk(chunks[indiceActual], duracionDe(indiceActual));
    palabrasMaximas = Math.max(palabrasMaximas, palabrasHasta(indiceActual));
  }

  function finalizar(): void {
    emitirEstado('finished');
    callbacks.onFin();
  }

  /** Muestra el chunk actual y agenda el avance al siguiente (o el fin). */
  function reproducirActual(tiempoObjetivo: number): void {
    tiempoObjetivoActual = tiempoObjetivo;
    mostrarChunkActual();
    const siguienteObjetivo = tiempoObjetivoActual + duracionDe(indiceActual);
    const retraso = Math.max(0, siguienteObjetivo - clock.ahora());
    timerId = clock.agendar(() => {
      timerId = null;
      transicionar(siguienteObjetivo);
    }, retraso);
  }

  /** Pasa al siguiente chunk contra el tiempo absoluto esperado (drift). */
  function transicionar(tiempoObjetivo: number): void {
    // Un cambio de chunkSize en vivo re-tokeniza recién ahora, al terminar el
    // chunk que se estaba mostrando con la config anterior.
    if (reconfigPendiente !== null) {
      chunks = reconfigPendiente.chunks;
      indiceActual = reconfigPendiente.indiceReanudar;
      reconfigPendiente = null;
      if (indiceActual >= chunks.length) {
        finalizar();
        return;
      }
      reproducirActual(tiempoObjetivo);
      return;
    }
    if (indiceActual >= chunks.length - 1) {
      finalizar();
      return;
    }
    indiceActual += 1;
    reproducirActual(tiempoObjetivo);
  }

  /** Cuenta regresiva 3·2·1 y, al terminar, arranca `playing` desde el actual. */
  function iniciarCuentaYReproducir(): void {
    emitirEstado('countdown');
    const base = clock.ahora();
    callbacks.onCuentaRegresiva(PASOS_CUENTA_REGRESIVA);
    for (let i = 1; i < PASOS_CUENTA_REGRESIVA; i += 1) {
      const paso = PASOS_CUENTA_REGRESIVA - i;
      clock.agendar(
        () => callbacks.onCuentaRegresiva(paso),
        i * DURACION_CUENTA_REGRESIVA_MS,
      );
    }
    const finCuenta = PASOS_CUENTA_REGRESIVA * DURACION_CUENTA_REGRESIVA_MS;
    timerId = clock.agendar(() => {
      timerId = null;
      emitirEstado('playing');
      reproducirActual(base + finCuenta);
    }, finCuenta);
  }

  /** Primer chunk de `lista` que contiene una palabra aún no mostrada. */
  function primerChunkPendiente(
    lista: Chunk[],
    palabrasMostradas: number,
  ): number {
    let acumulado = 0;
    for (let i = 0; i < lista.length; i += 1) {
      acumulado += lista[i].tokens.length;
      if (acumulado > palabrasMostradas) return i;
    }
    return lista.length; // todo el texto ya se mostró
  }

  return {
    play() {
      if (chunks.length === 0 || estado !== 'idle') return;
      indiceActual = 0;
      palabrasMaximas = 0;
      iniciarCuentaYReproducir();
    },
    pausar() {
      if (estado !== 'playing') return;
      cancelarTimer();
      emitirEstado('paused');
    },
    reanudar() {
      if (estado !== 'paused') return;
      iniciarCuentaYReproducir();
    },
    retroceder() {
      if (estado !== 'playing' && estado !== 'paused') return;
      indiceActual = Math.max(0, indiceActual - 1);
      if (estado === 'playing') {
        cancelarTimer();
        reproducirActual(clock.ahora());
      } else {
        mostrarChunkActual();
      }
    },
    reiniciar() {
      if (estado !== 'playing' && estado !== 'paused') return;
      indiceActual = 0;
      if (estado === 'playing') {
        cancelarTimer();
        reproducirActual(clock.ahora());
      } else {
        mostrarChunkActual();
      }
    },
    cambiarConfig(nueva: EngineConfig) {
      callbacks.onCerrarSegmento?.();
      const cambiaChunkSize = nueva.chunkSize !== config.chunkSize;
      config = nueva;
      // Solo cambia la duración: el chunk actual termina con la duración vieja
      // (su timer ya está agendado) y el siguiente ya usa `config` nueva.
      if (!cambiaChunkSize) return;
      // Cambia el tamaño: re-tokeniza y programa el reinicio desde la palabra
      // aún no mostrada, sin cortar el chunk en curso.
      const nuevos = tokenizar(texto, nueva.chunkSize);
      reconfigPendiente = {
        chunks: nuevos,
        indiceReanudar: primerChunkPendiente(nuevos, palabrasHasta(indiceActual)),
      };
    },
    estado() {
      return estado;
    },
    progreso(): ProgresoScheduler {
      return {
        indiceActual,
        palabrasMostradas: estado === 'idle' ? 0 : palabrasHasta(indiceActual),
        palabrasMaximas,
      };
    },
  };
}
