import './DominantGenreWidget.css';

export type DominantGenreState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'empty' }
  | { status: 'success'; genre: string; count: number };

export interface DominantGenreWidgetProps {
  /** État du chargement ou genre dominant et son nombre de films distincts, calculés par la source. */
  state: DominantGenreState;
}

export default function DominantGenreWidget({
  state,
}: DominantGenreWidgetProps) {
  return (
    <article
      className="dominant-genre-widget"
      aria-labelledby="dominant-genre-title"
    >
      <header>
        <p className="dominant-genre-eyebrow">Catalogue</p>
        <h2 id="dominant-genre-title">Genre dominant</h2>
      </header>
      <div
        className="dominant-genre-content"
        aria-busy={state.status === 'loading'}
      >
        {state.status === 'loading' ? (
          <p role="status">Chargement du genre dominant…</p>
        ) : state.status === 'error' ? (
          <p role="alert">Le genre dominant n’a pas pu être chargé.</p>
        ) : state.status === 'empty' ? (
          <p role="status">Aucun genre connu.</p>
        ) : (
          <div className="dominant-genre-value">
            <p className="dominant-genre-name">{state.genre}</p>
            <p>
              <strong>{state.count.toLocaleString('fr-FR')}</strong>{' '}
              <span>films</span>
            </p>
          </div>
        )}
      </div>
    </article>
  );
}
