// Puerto Clock (docs/01 "El puerto Clock" y docs/02 §2.4). El scheduler jamás
// usa setTimeout a pelo: agenda contra este puerto para (a) corregir drift
// contra tiempo absoluto y (b) ser 100% determinista en tests con un reloj
// falso. La interfaz vive en core (la posee quien la consume, DIP); `ports/`
// la re-exporta para catalogar el puerto sin crear el ciclo core↔ports que
// prohíbe la regla 1 de boundaries. `adapters/web` la implementa (módulo 9).

export interface Clock {
  /** Tiempo actual en ms (en producción, `performance.now()`). */
  ahora(): number;
  /** Agenda `alVencer` para dentro de `retrasoMs`. Devuelve el id del timer. */
  agendar(alVencer: () => void, retrasoMs: number): number;
  /** Cancela un timer agendado por su id. */
  cancelar(id: number): void;
}
