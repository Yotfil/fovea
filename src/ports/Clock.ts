// El puerto Clock se cataloga aquí junto a los demás puertos (docs/01), pero su
// interfaz canónica vive en core (la posee el scheduler, que la consume). Se
// re-exporta para no crear el ciclo core↔ports que prohíbe la regla 1 de
// boundaries: `ports/` sí puede importar de `core/`, `core/` no de `ports/`.
export type { Clock } from '../core/scheduler';
