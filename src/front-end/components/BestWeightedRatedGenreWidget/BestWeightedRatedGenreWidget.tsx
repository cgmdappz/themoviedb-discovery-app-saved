import './BestWeightedRatedGenreWidget.css';

export type BestWeightedRatedGenreState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'empty' }
  | { status: 'success'; genre: string; rating: number };

export interface BestWeightedRatedGenreWidgetProps {
  /** État du chargement, ou genre et note pondérée sur 10 déjà calculés par la source selon la formule validée. `empty` signifie qu'aucun genre n'a de résultat. Le composant n'applique aucune pondération. */
  state: BestWeightedRatedGenreState;
}

export default function BestWeightedRatedGenreWidget({
  state,
}: BestWeightedRatedGenreWidgetProps) {
  return (
    <article
      className="best-weighted-genre-widget"
      aria-labelledby="best-weighted-genre-title"
    >
      <header>
        <p className="best-weighted-genre-eyebrow">Catalogue</p>
        <h2 id="best-weighted-genre-title">Meilleure note pondérée</h2>
      </header>
      <div
        className="best-weighted-genre-content"
        aria-busy={state.status === 'loading'}
      >
        {state.status === 'loading' ? (
          <p role="status">Chargement du genre le mieux noté (pondéré)…</p>
        ) : state.status === 'error' ? (
          <p role="alert">
            Le genre le mieux noté (pondéré) n’a pas pu être chargé.
          </p>
        ) : state.status === 'empty' ? (
          <p role="status">Aucun genre n’a de note pondérée.</p>
        ) : (
          <div className="best-weighted-genre-value">
            <p className="best-weighted-genre-name">{state.genre}</p>
            <p className="best-weighted-genre-rating">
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
