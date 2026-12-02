import type { AverageMovieDurationState } from '../../components/AverageMovieDurationWidget/AverageMovieDurationWidget';
import type { AverageMovieRatingState } from '../../components/AverageMovieRatingWidget/AverageMovieRatingWidget';
import type { BestRatedGenreState } from '../../components/BestRatedGenreWidget/BestRatedGenreWidget';
import type { BestRoiMovieState } from '../../components/BestRoiMovieWidget/BestRoiMovieWidget';
import type { BestWeightedRatedGenreState } from '../../components/BestWeightedRatedGenreWidget/BestWeightedRatedGenreWidget';
import type { DominantGenreState } from '../../components/DominantGenreWidget/DominantGenreWidget';
import type { MostPopularMovieState } from '../../components/MostPopularMovieWidget/MostPopularMovieWidget';
import type { MostRepresentedCountryState } from '../../components/MostRepresentedCountryWidget/MostRepresentedCountryWidget';
import type { MoviesInDatabaseState } from '../../components/MoviesInDatabaseWidget/MoviesInDatabaseWidget';
import type { RepresentedGenresState } from '../../components/RepresentedGenresWidget/RepresentedGenresWidget';
import type { TopRatedMovieState } from '../../components/TopRatedMovieWidget/TopRatedMovieWidget';

/** A widget state that carries API data, excluding the page-managed loading and error states. */
type Loaded<State> = Exclude<State, { status: 'loading' | 'error' }>;

function invalid(): Error {
  return new Error('Invalid dashboard response');
}

function readObject(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null) throw invalid();
  return value as Record<string, unknown>;
}

function readNumber(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw invalid();
  return value;
}

function readCount(value: unknown): number {
  if (!Number.isSafeInteger(value) || (value as number) < 0) throw invalid();
  return value as number;
}

function readText(value: unknown): string {
  if (typeof value !== 'string' || value === '') throw invalid();
  return value;
}

function readNullable<T>(
  value: unknown,
  read: (value: unknown) => T,
): T | null {
  return value === null ? null : read(value);
}

function readMovie(value: unknown) {
  const movie = readObject(value);
  return {
    movie,
    title: readText(movie.title),
    year: readNullable(movie.year, readCount),
    posterUrl: readNullable(movie.posterUrl, readText),
  };
}

/** Each parser turns an API payload into a widget state or throws when it is malformed. */
export function parseMoviesCount(data: unknown): Loaded<MoviesInDatabaseState> {
  return { status: 'success', count: readCount(readObject(data).count) };
}

export function parseAverageRuntime(
  data: unknown,
): Loaded<AverageMovieDurationState> {
  const minutes = readNullable(readObject(data).minutes, readNumber);
  return minutes === null
    ? { status: 'empty' }
    : { status: 'success', minutes };
}

export function parseAverageRating(
  data: unknown,
): Loaded<AverageMovieRatingState> {
  const rating = readNullable(readObject(data).rating, readNumber);
  return rating === null ? { status: 'empty' } : { status: 'success', rating };
}

export function parseTopRated(data: unknown): Loaded<TopRatedMovieState> {
  const { movie: raw } = readObject(data);
  if (raw === null) return { status: 'empty' };
  const { movie, ...details } = readMovie(raw);
  return {
    status: 'success',
    movie: { ...details, rating: readNumber(movie.rating) },
  };
}

export function parseMostPopular(data: unknown): Loaded<MostPopularMovieState> {
  const { movie: raw } = readObject(data);
  if (raw === null) return { status: 'empty' };
  const { movie, ...details } = readMovie(raw);
  return {
    status: 'success',
    movie: {
      ...details,
      popularity: readNullable(movie.popularity, readNumber),
    },
  };
}

export function parseRoiMovie(data: unknown): Loaded<BestRoiMovieState> {
  const { movie: raw } = readObject(data);
  if (raw === null) return { status: 'empty' };
  const { movie, ...details } = readMovie(raw);
  return {
    status: 'success',
    movie: { ...details, roi: readNullable(movie.roi, readNumber) },
  };
}

export function parseGenresCount(
  data: unknown,
): Loaded<RepresentedGenresState> {
  return { status: 'success', count: readCount(readObject(data).count) };
}

export function parseDominantGenre(data: unknown): Loaded<DominantGenreState> {
  const { genre } = readObject(data);
  if (genre === null) return { status: 'empty' };
  const { name, count } = readObject(genre);
  return { status: 'success', genre: readText(name), count: readCount(count) };
}

/** Shared by the simple and weighted genre widgets, which accept the same state. */
export function parseRatedGenre(
  data: unknown,
): Loaded<BestRatedGenreState & BestWeightedRatedGenreState> {
  const { genre } = readObject(data);
  if (genre === null) return { status: 'empty' };
  const { name, rating } = readObject(genre);
  return {
    status: 'success',
    genre: readText(name),
    rating: readNumber(rating),
  };
}

export function parseMostRepresentedCountry(
  data: unknown,
): Loaded<MostRepresentedCountryState> {
  const { country } = readObject(data);
  if (country === null) return { status: 'empty' };
  const { name, count } = readObject(country);
  return {
    status: 'success',
    country: readText(name),
    count: readCount(count),
  };
}
