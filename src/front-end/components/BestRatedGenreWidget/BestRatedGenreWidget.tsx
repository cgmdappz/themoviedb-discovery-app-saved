import './BestRatedGenreWidget.css';

export type BestRatedGenreState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'empty' }
  | { status: 'success'; genre: string; rating: number };

export interface BestRatedGenreWidgetProps {
  /** État du chargement, ou genre ayant la meilleure moyenne simple (non pondérée) des notes valides, sur 10, calculée par la source. `empty` signifie qu'aucun genre n'a de note valide. */
  state: BestRatedGenreState;
}

export default function BestRatedGenreWidget({
  state,
}: BestRatedGenreWidgetProps) {
  return (
    <article
      className="best-rated-genre-widget"
      aria-labelledby="best-rated-genre-title"
    >
      <header>
        <p className="best-rated-genre-eyebrow">Catalogue</p>
        <h2 id="best-rated-genre-title">Meilleure note</h2>
        <p className="best-rated-genre-description">
          Moyenne simple, distincte de la note pondérée
        </p>
      </header>
      <div
        className="best-rated-genre-content"
        aria-busy={state.status === 'loading'}
      >
        {state.status === 'loading' ? (
          <p role="status">Chargement du genre le mieux noté…</p>
        ) : state.status === 'error' ? (
          <p role="alert">Le genre le mieux noté n’a pas pu être chargé.</p>
        ) : state.status === 'empty' ? (
          <p role="status">Aucun genre n’a de note valide.</p>
        ) : (
          <div className="best-rated-genre-value">
            <p className="best-rated-genre-name">{state.genre}</p>
            <p className="best-rated-genre-rating">
              <strong>
                {state.rating.toLocaleString('fr-FR', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </strong>
              <span>/ 10</span>
            </p>
          </div>
        )}
      </div>
    </article>
  );
}
