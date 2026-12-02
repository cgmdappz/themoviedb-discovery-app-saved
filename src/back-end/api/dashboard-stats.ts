import type { DatabaseSync, SQLOutputValue } from 'node:sqlite';

type Row = Record<string, SQLOutputValue>;

export interface DashboardRoute {
  /** Route path, relative to `/api/dashboard`. */
  path: string;
  /** Subject used in log and HTTP 500 messages. */
  label: string;
  query: (database: DatabaseSync) => unknown;
}

const POSTER_BASE_URL = 'https://image.tmdb.org/t/p/w342';

const regionNames = new Intl.DisplayNames(['fr'], { type: 'region' });

// TMDB details give English country names; prefer the French one when the code is valid.
function countryName(code: string, storedName: string): string {
  try {
    return regionNames.of(code)!;
  } catch {
    return storedName;
  }
}

// A rating is valid when at least one vote backs it; TMDB reports 0 for unrated movies.
const VALID_RATING = 'vote_average IS NOT NULL AND vote_count > 0';
const VALID_ROI = 'budget > 0 AND revenue >= 0';
const ROI = '(revenue - budget) * 100.0 / budget';

function getRow(database: DatabaseSync, sql: string): Row | undefined {
  return database.prepare(sql).get() as Row | undefined;
}

function pickMovie(
  database: DatabaseSync,
  field: 'rating' | 'popularity' | 'roi',
  expression: string,
  where: string,
  order: string,
): { movie: Record<string, unknown> | null } {
  const row = getRow(
    database,
    `SELECT title, release_year, poster_path, ${expression} AS value
     FROM movies WHERE ${where} ORDER BY ${order}, id LIMIT 1`,
  );
  if (!row) return { movie: null };
  return {
    movie: {
      title: row.title,
      year: row.release_year,
      posterUrl: row.poster_path
        ? `${POSTER_BASE_URL}${row.poster_path}`
        : null,
      [field]: row.value,
    },
  };
}

function pickGenreByRating(
  database: DatabaseSync,
  expression: string,
): { genre: { name: unknown; rating: unknown } | null } {
  const row = getRow(
    database,
    `SELECT g.name AS name, ${expression} AS rating
     FROM genres g
     JOIN movie_genres mg ON mg.genre_id = g.id
     JOIN movies m ON m.id = mg.movie_id
     WHERE m.vote_average IS NOT NULL AND m.vote_count > 0
     GROUP BY g.id
     ORDER BY rating DESC, g.name
     LIMIT 1`,
  );
  return { genre: row ? { name: row.name, rating: row.rating } : null };
}

export const dashboardRoutes: DashboardRoute[] = [
  {
    path: 'movies/count',
    label: 'movies in database',
    query: (database) => ({
      count: getRow(database, 'SELECT COUNT(*) AS count FROM movies')?.count,
    }),
  },
  {
    path: 'movies/average-runtime',
    label: 'average movie runtime',
    query: (database) => ({
      minutes: getRow(
        database,
        'SELECT AVG(runtime_minutes) AS minutes FROM movies',
      )?.minutes,
    }),
  },
  {
    path: 'movies/average-rating',
    label: 'average movie rating',
    query: (database) => ({
      rating: getRow(
        database,
        `SELECT AVG(vote_average) AS rating FROM movies WHERE ${VALID_RATING}`,
      )?.rating,
    }),
  },
  {
    path: 'movies/top-rated',
    label: 'top rated movie',
    query: (database) =>
      pickMovie(
        database,
        'rating',
        'vote_average',
        VALID_RATING,
        'vote_average DESC, vote_count DESC',
      ),
  },
  {
    path: 'movies/most-popular',
    label: 'most popular movie',
    query: (database) =>
      pickMovie(
        database,
        'popularity',
        'popularity',
        '1 = 1',
        'popularity IS NULL, popularity DESC',
      ),
  },
  {
    path: 'movies/best-roi',
    label: 'best ROI movie',
    query: (database) =>
      pickMovie(database, 'roi', ROI, VALID_ROI, 'value DESC'),
  },
  {
    path: 'movies/lowest-roi',
    label: 'lowest ROI movie',
    query: (database) =>
      pickMovie(database, 'roi', ROI, VALID_ROI, 'value ASC'),
  },
  {
    path: 'genres/count',
    label: 'represented genres',
    query: (database) => ({
      count: getRow(
        database,
        'SELECT COUNT(DISTINCT genre_id) AS count FROM movie_genres',
      )?.count,
    }),
  },
  {
    path: 'genres/dominant',
    label: 'dominant genre',
    query: (database) => {
      const row = getRow(
        database,
        `SELECT g.name AS name, COUNT(*) AS count
         FROM genres g JOIN movie_genres mg ON mg.genre_id = g.id
         GROUP BY g.id ORDER BY count DESC, g.name LIMIT 1`,
      );
      return { genre: row ? { name: row.name, count: row.count } : null };
    },
  },
  {
    path: 'genres/best-rated',
    label: 'best rated genre',
    query: (database) => pickGenreByRating(database, 'AVG(m.vote_average)'),
  },
  {
    // Validated formula: vote_average weighted by vote_count over the movies of a genre.
    path: 'genres/best-weighted-rated',
    label: 'best weighted rated genre',
    query: (database) =>
      pickGenreByRating(
        database,
        'SUM(m.vote_average * m.vote_count) * 1.0 / SUM(m.vote_count)',
      ),
  },
  {
    path: 'countries/most-represented',
    label: 'most represented country',
    query: (database) => {
      const row = getRow(
        database,
        `SELECT c.code AS code, c.name AS name, COUNT(*) AS count
         FROM countries c JOIN production_countries pc ON pc.country_code = c.code
         GROUP BY c.code ORDER BY count DESC, c.name LIMIT 1`,
      );
      if (!row) return { country: null };
      return {
        country: {
          name: countryName(String(row.code), String(row.name)),
          count: row.count,
        },
      };
    },
  },
];
