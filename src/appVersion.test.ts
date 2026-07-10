import { describe, expect, it } from 'vitest';

describe('__APP_VERSION__', () => {
  it('se inyecta desde package.json como versión semver', () => {
    expect(__APP_VERSION__).toMatch(/^\d+\.\d+\.\d+$/);
  });
});
