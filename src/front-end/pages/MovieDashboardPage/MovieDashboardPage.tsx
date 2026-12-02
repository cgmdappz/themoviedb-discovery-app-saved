import type { ComponentType } from 'react';
import AverageMovieDurationWidget from '../../components/AverageMovieDurationWidget/AverageMovieDurationWidget';
import AverageMovieRatingWidget from '../../components/AverageMovieRatingWidget/AverageMovieRatingWidget';
import BestRatedGenreWidget from '../../components/BestRatedGenreWidget/BestRatedGenreWidget';
import BestRoiMovieWidget from '../../components/BestRoiMovieWidget/BestRoiMovieWidget';
import BestWeightedRatedGenreWidget from '../../components/BestWeightedRatedGenreWidget/BestWeightedRatedGenreWidget';
import DominantGenreWidget from '../../components/DominantGenreWidget/DominantGenreWidget';
import LowestRoiMovieWidget from '../../components/LowestRoiMovieWidget/LowestRoiMovieWidget';
import MostPopularMovieWidget from '../../components/MostPopularMovieWidget/MostPopularMovieWidget';
import MostRepresentedCountryWidget from '../../components/MostRepresentedCountryWidget/MostRepresentedCountryWidget';
import MoviesInDatabaseWidget from '../../components/MoviesInDatabaseWidget/MoviesInDatabaseWidget';
import RepresentedGenresWidget from '../../components/RepresentedGenresWidget/RepresentedGenresWidget';
import TopRatedMovieWidget from '../../components/TopRatedMovieWidget/TopRatedMovieWidget';
import {
  parseAverageRating,
  parseAverageRuntime,
  parseDominantGenre,
  parseGenresCount,
  parseMostPopular,
  parseMostRepresentedCountry,
  parseMoviesCount,
  parseRatedGenre,
  parseRoiMovie,
  parseTopRated,
} from './dashboardParsers';
import './MovieDashboardPage.css';
import {
  useDashboardResource,
  type DashboardResourceState,
} from './useDashboardResource';

interface DashboardWidgetProps<State> {
  url: string;
  parse: (data: unknown) => State;
  Widget: ComponentType<{ state: DashboardResourceState<State> }>;
}

function DashboardWidget<State>({
  url,
  parse,
  Widget,
}: DashboardWidgetProps<State>) {
  return <Widget state={useDashboardResource(url, parse)} />;
}

export default function MovieDashboardPage() {
  return (
    <main className="app-shell movie-dashboard">
      <header className="app-header">
        <p className="movie-dashboard-eyebrow">TMDB Discovery</p>
        <h1>Tableau de bord des films</h1>
        <h2>
          Explorez les informations disponibles sur les films, leurs genres et
          leurs pays de production.
        </h2>
      </header>
      <section className="movie-dashboard-widgets" aria-label="Catalogue">
        <DashboardWidget
          url="/api/dashboard/movies/count"
          parse={parseMoviesCount}
          Widget={MoviesInDatabaseWidget}
        />
        <DashboardWidget
          url="/api/dashboard/movies/average-runtime"
          parse={parseAverageRuntime}
          Widget={AverageMovieDurationWidget}
        />
        <DashboardWidget
          url="/api/dashboard/movies/average-rating"
          parse={parseAverageRating}
          Widget={AverageMovieRatingWidget}
        />
      </section>
      <section
        className="movie-dashboard-widgets movie-dashboard-widgets-movies"
        aria-label="Films remarquables"
      >
        <DashboardWidget
          url="/api/dashboard/movies/top-rated"
          parse={parseTopRated}
          Widget={TopRatedMovieWidget}
        />
        <DashboardWidget
          url="/api/dashboard/movies/most-popular"
          parse={parseMostPopular}
          Widget={MostPopularMovieWidget}
        />
        <DashboardWidget
          url="/api/dashboard/movies/best-roi"
          parse={parseRoiMovie}
          Widget={BestRoiMovieWidget}
        />
        <DashboardWidget
          url="/api/dashboard/movies/lowest-roi"
          parse={parseRoiMovie}
          Widget={LowestRoiMovieWidget}
        />
      </section>
      <section className="movie-dashboard-widgets" aria-label="Genres">
        <DashboardWidget
          url="/api/dashboard/genres/count"
          parse={parseGenresCount}
          Widget={RepresentedGenresWidget}
        />
        <DashboardWidget
          url="/api/dashboard/genres/dominant"
          parse={parseDominantGenre}
          Widget={DominantGenreWidget}
        />
        <DashboardWidget
          url="/api/dashboard/genres/best-rated"
          parse={parseRatedGenre}
          Widget={BestRatedGenreWidget}
        />
        <DashboardWidget
          url="/api/dashboard/genres/best-weighted-rated"
          parse={parseRatedGenre}
          Widget={BestWeightedRatedGenreWidget}
        />
      </section>
      <section className="movie-dashboard-widgets" aria-label="Pays">
        <DashboardWidget
          url="/api/dashboard/countries/most-represented"
          parse={parseMostRepresentedCountry}
          Widget={MostRepresentedCountryWidget}
        />
      </section>
    </main>
  );
}
