import { describe, expect, it } from 'vitest';

import type { EngineConfig } from '../configResolver';
import type { Clock } from './Clock';
import { crearScheduler } from './crearScheduler';
import type { EstadoScheduler } from './Scheduler';

// Casos S1–S6 de docs/02 §2.4 con reloj falso (timing 100% determinista) más
// bordes. La cuenta regresiva antepone un prefijo fijo de 3×1000ms antes de
// que arranque `playing`; los tiempos de la spec (t=0,400,800…) son relativos
// a ese arranque.

const PREFIJO_CUENTA_MS = 3000; // 3 pasos × 1000ms

const CONFIG_1x400: EngineConfig = { chunkSize: 1, durationMs: 400, wpm: 150 };
const CONFIG_3x400: EngineConfig = { chunkSize: 3, durationMs: 400, wpm: 450 };

// --- Reloj falso: cola de timers que se disparan al avanzar el tiempo. ---
interface RelojFalso {
  clock: Clock;
  /** Avanza el tiempo `ms` y dispara en orden los timers vencidos. */
  avanzar(ms: number): void;
  /** Dispara el próximo timer poniendo `ahora` en su vencimiento + jitter. */
  dispararProximo(jitterMs?: number): void;
  /** Tiempo absoluto objetivo de cada `agendar` (para verificar drift). */
  objetivosAgendados: number[];
  hayTimers(): boolean;
}

function crearRelojFalso(): RelojFalso {
  let ahora = 0;
  let siguienteId = 1;
  const timers = new Map<
    number,
    { tiempoVencimiento: number; alVencer: () => void }
  >();
  const objetivosAgendados: number[] = [];

  const clock: Clock = {
    ahora: () => ahora,
    agendar: (alVencer, retrasoMs) => {
      const id = siguienteId++;
      const tiempoVencimiento = ahora + retrasoMs;
      objetivosAgendados.push(tiempoVencimiento);
      timers.set(id, { tiempoVencimiento, alVencer });
      return id;
    },
    cancelar: (id) => {
      timers.delete(id);
    },
  };

  function proximoTimer(hasta: number): [number, () => void] | null {
    let elegido: { id: number; venc: number; alVencer: () => void } | null =
      null;
    for (const [id, t] of timers) {
      if (
        t.tiempoVencimiento <= hasta &&
        (elegido === null || t.tiempoVencimiento < elegido.venc)
      ) {
        elegido = { id, venc: t.tiempoVencimiento, alVencer: t.alVencer };
      }
    }
    if (elegido === null) return null;
    return [elegido.id, elegido.alVencer];
  }

  return {
    clock,
    objetivosAgendados,
    hayTimers: () => timers.size > 0,
    avanzar(ms) {
      const objetivo = ahora + ms;
      for (;;) {
        const proximo = proximoTimer(objetivo);
        if (proximo === null) break;
        const [id, alVencer] = proximo;
        const venc = timers.get(id)!.tiempoVencimiento;
        timers.delete(id);
        ahora = venc;
        alVencer();
      }
      ahora = objetivo;
    },
    dispararProximo(jitterMs = 0) {
      const proximo = proximoTimer(Number.POSITIVE_INFINITY);
      if (proximo === null) return;
      const [id, alVencer] = proximo;
      const venc = timers.get(id)!.tiempoVencimiento;
      timers.delete(id);
      ahora = venc + jitterMs;
      alVencer();
    },
  };
}

// --- Registro de eventos emitidos, con el instante en que se emiten. ---
type Evento =
  | { tipo: 'estado'; t: number; estado: EstadoScheduler }
  | { tipo: 'cuenta'; t: number; paso: number }
  | { tipo: 'chunk'; t: number; tokens: string[]; duracionMs: number }
  | { tipo: 'fin'; t: number }
  | { tipo: 'segmento'; t: number };

function crearEscenario(texto: string, config: EngineConfig) {
  const reloj = crearRelojFalso();
  const eventos: Evento[] = [];
  const sch = crearScheduler(texto, config, reloj.clock, {
    onMostrarChunk: (chunk, duracionMs) =>
      eventos.push({
        tipo: 'chunk',
        t: reloj.clock.ahora(),
        tokens: chunk.tokens,
        duracionMs,
      }),
    onCuentaRegresiva: (paso) =>
      eventos.push({ tipo: 'cuenta', t: reloj.clock.ahora(), paso }),
    onCambioEstado: (estado) =>
      eventos.push({ tipo: 'estado', t: reloj.clock.ahora(), estado }),
    onFin: () => eventos.push({ tipo: 'fin', t: reloj.clock.ahora() }),
    onCerrarSegmento: () =>
      eventos.push({ tipo: 'segmento', t: reloj.clock.ahora() }),
  });
  return { sch, eventos, reloj };
}

const soloChunks = (eventos: Evento[]) =>
  eventos.filter((e): e is Extract<Evento, { tipo: 'chunk' }> => e.tipo === 'chunk');

/** Lleva el scheduler hasta el arranque de `playing` (tras la cuenta regresiva). */
function arrancar(reloj: RelojFalso) {
  reloj.avanzar(PREFIJO_CUENTA_MS);
}

describe('crearScheduler — S1: play con 3 chunks de 400ms', () => {
  it('muestra chunks en t=0,400,800 (relativos) y termina en t=1200', () => {
    const { eventos, reloj, sch } = crearEscenario('uno dos tres', CONFIG_1x400);
    sch.play();
    // Cuenta regresiva 3·2·1 antes de arrancar.
    expect(eventos.filter((e) => e.tipo === 'cuenta').map((e) => e.paso)).toEqual(
      [3],
    );
    reloj.avanzar(1000);
    reloj.avanzar(1000);
    reloj.avanzar(1000); // t=3000 → arranca playing y muestra chunk 0
    reloj.avanzar(400);
    reloj.avanzar(400);
    reloj.avanzar(400); // t=4200 → fin

    const chunks = soloChunks(eventos);
    expect(chunks.map((c) => c.tokens)).toEqual([['uno'], ['dos'], ['tres']]);
    expect(chunks.every((c) => c.duracionMs === 400)).toBe(true);

    const inicio = chunks[0].t;
    expect(inicio).toBe(PREFIJO_CUENTA_MS);
    expect(chunks.map((c) => c.t - inicio)).toEqual([0, 400, 800]);

    const fin = eventos.find((e) => e.tipo === 'fin');
    expect(fin?.t).toBe(4200);
    expect(fin!.t - inicio).toBe(1200);
    expect(sch.estado()).toBe('finished');
  });
});

describe('crearScheduler — S2: pausa y reanudación', () => {
  it('no emite nada durante la pausa y re-muestra el chunk actual tras la cuenta', () => {
    const { eventos, reloj, sch } = crearEscenario('uno dos tres', CONFIG_1x400);
    sch.play();
    arrancar(reloj); // chunk 0 (uno) @3000
    reloj.avanzar(400); // chunk 1 (dos) @3400
    reloj.avanzar(200); // t=3600, a mitad del chunk 1

    const chunksAntes = soloChunks(eventos).length;
    sch.pausar();
    expect(sch.estado()).toBe('paused');

    reloj.avanzar(10000); // nada debe pasar mientras está pausado
    expect(soloChunks(eventos).length).toBe(chunksAntes);
    expect(eventos.some((e) => e.tipo === 'fin')).toBe(false);

    sch.reanudar();
    expect(sch.estado()).toBe('countdown');
    arrancar(reloj); // nueva cuenta regresiva → re-muestra chunk 1 (dos)

    const chunks = soloChunks(eventos);
    expect(chunks.length).toBe(chunksAntes + 1);
    expect(chunks[chunks.length - 1].tokens).toEqual(['dos']);
    expect(sch.estado()).toBe('playing');
  });
});

describe('crearScheduler — S3: retroceso (tap)', () => {
  it('muestra el chunk anterior pero conserva la posición máxima', () => {
    const { eventos, reloj, sch } = crearEscenario(
      'uno dos tres cuatro',
      CONFIG_1x400,
    );
    sch.play();
    arrancar(reloj); // uno @3000
    reloj.avanzar(400); // dos @3400
    reloj.avanzar(400); // tres @3800 → índice 2

    expect(sch.progreso().palabrasMaximas).toBe(3);

    sch.retroceder();
    expect(sch.estado()).toBe('playing');
    expect(soloChunks(eventos).at(-1)?.tokens).toEqual(['dos']);
    expect(sch.progreso().indiceActual).toBe(1);
    expect(sch.progreso().palabrasMostradas).toBe(2);
    expect(sch.progreso().palabrasMaximas).toBe(3); // la máxima no baja
  });

  it('estando pausado, retrocede al anterior y sigue pausado', () => {
    const { eventos, reloj, sch } = crearEscenario('uno dos tres', CONFIG_1x400);
    sch.play();
    arrancar(reloj); // uno @3000
    reloj.avanzar(400); // dos, índice 1
    sch.pausar();

    const antes = soloChunks(eventos).length;
    sch.retroceder();
    expect(sch.estado()).toBe('paused');
    expect(sch.progreso().indiceActual).toBe(0);
    expect(soloChunks(eventos).length).toBe(antes + 1);
    expect(soloChunks(eventos).at(-1)?.tokens).toEqual(['uno']);
  });

  it('retroceder en el primer chunk no baja de 0', () => {
    const { reloj, sch } = crearEscenario('uno dos', CONFIG_1x400);
    sch.play();
    arrancar(reloj); // uno @3000, índice 0
    sch.retroceder();
    expect(sch.progreso().indiceActual).toBe(0);
  });
});

describe('crearScheduler — S4: reinicio (hold)', () => {
  it('vuelve a la posición 0 conservando el estado playing', () => {
    const { reloj, sch } = crearEscenario('uno dos tres', CONFIG_1x400);
    sch.play();
    arrancar(reloj);
    reloj.avanzar(400); // índice 1

    sch.reiniciar();
    expect(sch.progreso().indiceActual).toBe(0);
    expect(sch.estado()).toBe('playing');
    expect(sch.progreso().palabrasMaximas).toBe(2); // no baja
  });

  it('estando pausado, reinicia y sigue pausado', () => {
    const { reloj, sch } = crearEscenario('uno dos tres', CONFIG_1x400);
    sch.play();
    arrancar(reloj);
    reloj.avanzar(400); // índice 1
    sch.pausar();

    sch.reiniciar();
    expect(sch.progreso().indiceActual).toBe(0);
    expect(sch.estado()).toBe('paused');
  });
});

describe('crearScheduler — S5: cambio de config en vivo', () => {
  it('cierra segmento y los siguientes chunks pasan a tamaño 3', () => {
    const { eventos, reloj, sch } = crearEscenario(
      'uno dos tres cuatro cinco seis',
      CONFIG_1x400,
    );
    sch.play();
    arrancar(reloj); // uno @3000
    reloj.avanzar(400); // dos @3400 (índice 1, 2 palabras mostradas)
    reloj.avanzar(200); // t=3600, a mitad del chunk actual

    sch.cambiarConfig(CONFIG_3x400);
    expect(eventos.some((e) => e.tipo === 'segmento')).toBe(true);

    reloj.avanzar(200); // t=3800 → siguiente chunk, ya con el nuevo tamaño
    const ultimo = soloChunks(eventos).at(-1);
    expect(ultimo?.tokens.length).toBe(3);
  });

  it('cambiar chunkSize estando pausado aplica al reanudar, desde el siguiente chunk', () => {
    const { eventos, reloj, sch } = crearEscenario(
      'uno dos tres cuatro cinco seis',
      CONFIG_1x400,
    );
    sch.play();
    arrancar(reloj); // uno @3000
    reloj.avanzar(400); // dos, índice 1 (2 palabras mostradas)
    sch.pausar();

    sch.cambiarConfig(CONFIG_3x400);
    expect(eventos.some((e) => e.tipo === 'segmento')).toBe(true);

    sch.reanudar();
    arrancar(reloj); // re-muestra el chunk actual con el tamaño viejo (dos)
    expect(soloChunks(eventos).at(-1)?.tokens).toEqual(['dos']);

    reloj.avanzar(400); // el siguiente ya viene re-tokenizado a tamaño 3
    expect(soloChunks(eventos).at(-1)?.tokens.length).toBe(3);
  });

  it('cambiar solo la duración no re-tokeniza', () => {
    const { eventos, reloj, sch } = crearEscenario('uno dos tres', CONFIG_1x400);
    sch.play();
    arrancar(reloj); // uno @3000
    sch.cambiarConfig({ chunkSize: 1, durationMs: 200, wpm: 300 });
    reloj.avanzar(400); // dos con la nueva duración

    const ultimo = soloChunks(eventos).at(-1);
    expect(ultimo?.tokens).toEqual(['dos']);
    expect(ultimo?.duracionMs).toBe(200);
  });
});

describe('crearScheduler — S6: corrección de drift', () => {
  it('agenda contra el tiempo absoluto esperado pese al jitter del reloj', () => {
    const { reloj, sch } = crearEscenario('uno dos tres', CONFIG_1x400);
    sch.play();
    const jitters = [7, -5, 9, -8, 3, -6];
    for (const j of jitters) {
      if (reloj.hayTimers()) reloj.dispararProximo(j);
    }
    // Objetivos absolutos: cuenta (1000,2000,3000) + chunks (3400,3800) + fin (4200).
    expect(reloj.objetivosAgendados).toEqual([
      1000, 2000, 3000, 3400, 3800, 4200,
    ]);
    expect(sch.estado()).toBe('finished');
  });
});

describe('crearScheduler — bordes', () => {
  it('texto vacío no arranca: sin eventos y estado idle', () => {
    const { eventos, reloj, sch } = crearEscenario('   ', CONFIG_1x400);
    sch.play();
    arrancar(reloj);
    reloj.avanzar(5000);
    expect(eventos).toEqual([]);
    expect(sch.estado()).toBe('idle');
  });
});
