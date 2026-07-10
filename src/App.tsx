/*
 * Demo mínima del scaffold: muestra los tokens de los temas y sirve para
 * calibrar la paleta en pantalla. Se reemplaza por la app real en el módulo 10.
 */

const temasDeLectura = [
  { id: 'noche', etiqueta: 'Noche' },
  { id: 'papel', etiqueta: 'Papel' },
  { id: 'blanco', etiqueta: 'Blanco puro' },
  { id: 'gris', etiqueta: 'Gris neutro' },
];

export function App() {
  return (
    <div data-theme="claro" className="min-h-screen bg-surface text-text-primary">
      <main className="mx-auto max-w-2xl space-y-8 p-8">
        <header>
          <h1 className="font-display text-display font-semibold">
            Fovea<span className="text-accent-focal">.</span>
          </h1>
          <p className="text-text-secondary">Entrenamiento de lectura rápida en español.</p>
        </header>

        <section aria-label="Temas de lectura" className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {temasDeLectura.map((tema) => (
            <div
              key={tema.id}
              data-reading-theme={tema.id}
              className="rounded-xl border border-border bg-surface p-6 text-center"
            >
              <p className="font-display text-display-xl text-text-active">
                pala<span className="text-accent-focal">b</span>ra
              </p>
              <p className="mt-2 text-body-sm text-text-dim">{tema.etiqueta}</p>
              <p className="font-data text-data tabular-nums text-text-secondary">324 WPM</p>
            </div>
          ))}
        </section>

        <footer className="font-data text-data text-text-dim">v{__APP_VERSION__}</footer>
      </main>
    </div>
  );
}
