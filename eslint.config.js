import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import boundaries from 'eslint-plugin-boundaries';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist', 'coverage'] },

  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    },
  },

  /*
   * Reglas de dependencia entre capas (docs/01). Los archivos sueltos en la
   * raíz de src/ (main.tsx, App.tsx: el composition root) quedan fuera de la
   * clasificación a propósito: son el único lugar donde se permite importar
   * adapters para componer la app.
   */
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: { boundaries },
    settings: {
      'import/resolver': { typescript: {} },
      'boundaries/include': ['src/**/*'],
      'boundaries/elements': [
        { type: 'core', pattern: 'src/core' },
        { type: 'ports', pattern: 'src/ports' },
        { type: 'adapters', pattern: 'src/adapters' },
        { type: 'ui', pattern: 'src/ui' },
        { type: 'content', pattern: 'src/content' },
      ],
    },
    rules: {
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          message: 'La capa "{{from.type}}" no puede importar de "{{to.type}}" (docs/01)',
          policies: [
            {
              from: { element: { types: 'core' } },
              allow: { to: { element: { types: 'core' } } },
            },
            {
              from: { element: { types: 'ports' } },
              allow: { to: { element: { types: { anyOf: ['ports', 'core'] } } } },
            },
            {
              from: { element: { types: 'adapters' } },
              allow: { to: { element: { types: { anyOf: ['adapters', 'ports', 'core'] } } } },
            },
            {
              from: { element: { types: 'ui' } },
              allow: { to: { element: { types: { anyOf: ['ui', 'core', 'ports', 'content'] } } } },
            },
            {
              from: { element: { types: 'content' } },
              allow: { to: { element: { types: { anyOf: ['content', 'core'] } } } },
            },
          ],
        },
      ],
    },
  },

  prettier,
);
