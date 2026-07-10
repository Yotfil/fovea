import type { Config } from 'tailwindcss';

/*
 * Único Tailwind config del proyecto (docs/05 §5.2).
 * Expone SOLO tokens semánticos: los primitivos viven en src/styles/tokens.css
 * y cambian por tema vía data-theme / data-reading-theme. Por eso `colors`
 * reemplaza por completo la paleta por defecto: un hex o un `red-500` en un
 * componente no compila a nada.
 */

/** Color semántico que respeta los modificadores de opacidad de Tailwind. */
function colorSemantico(variable: string): string {
  return `rgb(var(${variable}) / <alpha-value>)`;
}

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      surface: colorSemantico('--color-surface'),
      'surface-raised': colorSemantico('--color-surface-raised'),
      'text-primary': colorSemantico('--color-text-primary'),
      'text-secondary': colorSemantico('--color-text-secondary'),
      'text-dim': colorSemantico('--color-text-dim'),
      'text-active': colorSemantico('--color-text-active'),
      'accent-focal': colorSemantico('--color-accent-focal'),
      border: colorSemantico('--color-border'),
      success: colorSemantico('--color-success'),
      danger: colorSemantico('--color-danger'),
    },
    fontFamily: {
      display: ['Literata Variable', 'Georgia', 'serif'],
      body: ['Inter Variable', 'system-ui', 'sans-serif'],
      data: ['JetBrains Mono Variable', 'ui-monospace', 'monospace'],
    },
    extend: {
      /* Escala tipográfica por roles (docs/05 §5.4), no tamaños sueltos. */
      fontSize: {
        'display-xl': ['3.5rem', { lineHeight: '1.1' }],
        display: ['1.75rem', { lineHeight: '1.2' }],
        body: ['1rem', { lineHeight: '1.5' }],
        'body-sm': ['0.875rem', { lineHeight: '1.45' }],
        data: ['0.875rem', { lineHeight: '1.2' }],
      },
    },
  },
  plugins: [],
} satisfies Config;
