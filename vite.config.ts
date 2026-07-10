import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import packageJson from './package.json';

export default defineConfig({
  plugins: [react()],
  define: {
    /* Versión visible en la app (pantalla de Perfil/Ajustes) para verificar
     * qué release se está viendo. Fuente única: package.json. */
    __APP_VERSION__: JSON.stringify(packageJson.version),
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
  },
});
