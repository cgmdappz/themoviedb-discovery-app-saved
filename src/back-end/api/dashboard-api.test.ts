import { DatabaseSync } from 'node:sqlite';
import type {
  Express,
  NextFunction,
  Request,
  RequestHandler,
  Response,
} from 'express';
import { afterEach, describe, expect, it, vi } from 'vitest';
vi.mock('../database/schema', async (importOriginal) => {
  const schema = await importOriginal<typeof import('../database/schema')>();
  return {
    ...schema,
    getDatabase: vi.fn(),
  };
});

import { getDatabase, initializeSchema } from '../database/schema';
import { registerDashboardApi } from './dashboard-api';

const databases: Array<{
  database: DatabaseSync;
  close: ReturnType<typeof vi.spyOn>;
}> = [];

afterEach(() => {
  for (const { database, close } of databases.splice(0)) {
    close.mockRestore();
    database.close();
  }
  vi.restoreAllMocks();
});

function createDatabase(initialize = true): DatabaseSync {
  const database = new DatabaseSync(':memory:');
  if (initialize) initializeSchema(database);
  const close = vi.spyOn(database, 'close').mockImplementation(() => {});
  databases.push({ database, close });
  return database;
}

function captureHandlers(
  openDatabase?: () => DatabaseSync,
): Map<string, RequestHandler> {
  const handlers = new Map<string, RequestHandler>();
  const app = {
    get: (path: string, routeHandler: RequestHandler) => {
      handlers.set(path, routeHandler);
    },
  } as unknown as Express;

  if (openDatabase) {
    registerDashboardApi(app, openDatabase);
  } else {
    registerDashboardApi(app);
  }
  return handlers;
}

function captureHandler(
  openDatabase?: () => DatabaseSync,
  route = 'movies/count',
): RequestHandler {
  const handler = captureHandlers(openDatabase).get(`/api/dashboard/${route}`);
  if (!handler) throw new Error(`Dashboard route ${route} was not registered`);
  return handler;
}

function createResponse(): Response & {
  json: ReturnType<typeof vi.fn>;
  status: ReturnType<typeof vi.fn>;
} {
  const response = {
    json: vi.fn(),
    status: vi.fn(),
  };
  response.status.mockReturnValue(response);
  return response as unknown as Response & typeof response;
}

function invokeRoute(handler: RequestHandler, response: Response): void {
  handler({} as Request, response, vi.fn() as NextFunction);
}

describe('GET /api/dashboard/movies/count', () => {
  it('uses the default database connection when no factory is provided', () => {
    const database = createDatabase();
    vi.mocked(getDatabase).mockReturnValueOnce(database);
    const handler = captureHandler();
    const response = createResponse();

    invokeRoute(handler, response);

    expect(getDatabase).toHaveBeenCalledOnce();
    expect(response.json).toHaveBeenCalledWith({ count: 0 });
    expect(databases[0]?.close).toHaveBeenCalledOnce();
  });

  it('returns zero for an initialized database with no movies and closes it', () => {
    const database = createDatabase();
    const handler = captureHandler(() => database);
    const response = createResponse();

    invokeRoute(handler, response);

    expect(response.json).toHaveBeenCalledWith({ count: 0 });
    expect(
      database.prepare('SELECT COUNT(*) AS count FROM movies').get(),
    ).toEqual({ count: 0 });
    expect(databases[0]?.close).toHaveBeenCalledOnce();
  });

  it('returns the number of stored movies and closes the database', () => {
    const database = createDatabase();
    database
      .prepare(`
        INSERT INTO movies (
          id, title, original_title, original_language, overview, collected_at
        ) VALUES (?, ?, ?, ?, ?, ?)
      `)
      .run(1, 'Film one', 'Film one', 'en', '', '2026-11-17');
    database
      .prepare(`
        INSERT INTO movies (
          id, title, original_title, original_language, overview, collected_at
        ) VALUES (?, ?, ?, ?, ?, ?)
      `)
      .run(2, 'Film two', 'Film two', 'fr', '', '2026-11-17');
    const handler = captureHandler(() => database);
    const response = createResponse();

    invokeRoute(handler, response);

    expect(response.json).toHaveBeenCalledWith({ count: 2 });
    expect(databases[0]?.close).toHaveBeenCalledOnce();
  });

  it('logs database errors and returns HTTP 500 while closing an opened connection', () => {
    const database = createDatabase(false);
    const handler = captureHandler(() => database);
    const response = createResponse();
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});

    invokeRoute(handler, response);

    expect(error).toHaveBeenCalledOnce();
    expect(response.status).toHaveBeenCalledWith(500);
    expect(response.json).toHaveBeenCalledWith({
      error: 'Failed to fetch movies in database',
    });
    expect(databases[0]?.close).toHaveBeenCalledOnce();
  });

  it('returns HTTP 500 when opening the database fails', () => {
    const openError = new Error('Database unavailable');
    const handler = captureHandler(() => {
      throw openError;
    });
    const response = createResponse();
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});

    invokeRoute(handler, response);

    expect(error).toHaveBeenCalledWith(
      'Error fetching movies in database:',
      openError,
    );
    expect(response.status).toHaveBeenCalledWith(500);
    expect(response.json).toHaveBeenCalledWith({
      error: 'Failed to fetch movies in database',
    });
  });
});

function insertMovie(
  database: DatabaseSync,
  movie: {
    id: number;
    title: string;
    date?: string;
    posterPath?: string;
    popularity?: number;
    voteAverage: number;
    voteCount: number;
    runtime?: number;
    budget?: number;
    revenue?: number;
    genreIds?: number[];
    countryCodes?: string[];
  },
): void {
  database
    .prepare(`
      INSERT INTO movies (
        id, title, original_title, original_language, overview, release_date,
        poster_path, popularity, vote_average, vote_count, runtime_minutes,
        budget, revenue, collected_at
      ) VALUES (?, ?, ?, 'en', '', ?, ?, ?, ?, ?, ?, ?, ?, '2026-11-17')
    `)
    .run(
      movie.id,
      movie.title,
      movie.title,
      movie.date ?? null,
      movie.posterPath ?? null,
      movie.popularity ?? null,
      movie.voteAverage,
      movie.voteCount,
      movie.runtime ?? null,
      movie.budget ?? null,
      movie.revenue ?? null,
    );
  for (const genreId of movie.genreIds ?? []) {
    database
      .prepare('INSERT INTO movie_genres (movie_id, genre_id) VALUES (?, ?)')
      .run(movie.id, genreId);
  }
  for (const code of movie.countryCodes ?? []) {
    database
      .prepare(
        'INSERT INTO production_countries (movie_id, country_code) VALUES (?, ?)',
      )
      .run(movie.id, code);
  }
}

function insertReferenceData(database: DatabaseSync): void {
  database.exec(`
    INSERT INTO genres (id, name) VALUES (1, 'Drame'), (2, 'Animation'), (3, 'Horreur');
    INSERT INTO countries (code, name) VALUES ('FR', 'France'), ('US', 'États-Unis');
  `);
}

// Drame has the best simple average (7.33) but Animation the best weighted one (7).
function createCatalogue(): DatabaseSync {
  const database = createDatabase();
  insertReferenceData(database);
  insertMovie(database, {
    id: 1,
    title: 'Alpha',
    date: '2020-01-01',
    posterPath: '/a.jpg',
    popularity: 50,
    voteAverage: 7,
    voteCount: 500,
    runtime: 100,
    budget: 100,
    revenue: 300,
    genreIds: [1, 2],
    countryCodes: ['FR', 'US'],
  });
  insertMovie(database, {
    id: 2,
    title: 'Beta',
    date: '2021-05-05',
    popularity: 90.5,
    voteAverage: 5,
    voteCount: 1000,
    runtime: 120,
    budget: 1000,
    revenue: 500,
    genreIds: [1],
    countryCodes: ['FR'],
  });
  insertMovie(database, {
    id: 3,
    title: 'Gamma',
    voteAverage: 10,
    voteCount: 1,
    genreIds: [1],
  });
  insertMovie(database, {
    id: 4,
    title: 'Delta',
    voteAverage: 0,
    voteCount: 0,
    genreIds: [3],
  });
  return database;
}

function readRoute(database: DatabaseSync, route: string): unknown {
  const response = createResponse();
  invokeRoute(
    captureHandler(() => database, route),
    response,
  );
  return response.json.mock.calls[0]?.[0];
}

describe('dashboard statistics routes', () => {
  it.each([
    ['movies/count', { count: 4 }],
    ['movies/average-runtime', { minutes: 110 }],
    [
      'movies/top-rated',
      { movie: { title: 'Gamma', year: null, posterUrl: null, rating: 10 } },
    ],
    [
      'movies/most-popular',
      {
        movie: {
          title: 'Beta',
          year: 2021,
          posterUrl: null,
          popularity: 90.5,
        },
      },
    ],
    [
      'movies/best-roi',
      {
        movie: {
          title: 'Alpha',
          year: 2020,
          posterUrl: 'https://image.tmdb.org/t/p/w342/a.jpg',
          roi: 200,
        },
      },
    ],
    [
      'movies/lowest-roi',
      { movie: { title: 'Beta', year: 2021, posterUrl: null, roi: -50 } },
    ],
    ['genres/count', { count: 3 }],
    ['genres/dominant', { genre: { name: 'Drame', count: 3 } }],
    ['countries/most-represented', { country: { name: 'France', count: 2 } }],
  ])('GET %s returns the catalogue result', (route, expected) => {
    expect(readRoute(createCatalogue(), route)).toEqual(expected);
  });

  it('averages only valid ratings, ignoring movies without votes', () => {
    const result = readRoute(createCatalogue(), 'movies/average-rating') as {
      rating: number;
    };

    expect(result.rating).toBeCloseTo(22 / 3);
  });

  it('computes the simple genre average without weighting by votes', () => {
    const result = readRoute(createCatalogue(), 'genres/best-rated') as {
      genre: { name: string; rating: number };
    };

    expect(result.genre.name).toBe('Drame');
    expect(result.genre.rating).toBeCloseTo(22 / 3);
  });

  it('weights vote_average by vote_count over the movies of a genre', () => {
    const result = readRoute(
      createCatalogue(),
      'genres/best-weighted-rated',
    ) as { genre: { name: string; rating: number } };

    expect(result.genre.name).toBe('Animation');
    expect(result.genre.rating).toBeCloseTo(7);
  });

  it('returns a null popularity when only unknown popularities exist', () => {
    const database = createDatabase();
    insertMovie(database, {
      id: 1,
      title: 'Unknown',
      voteAverage: 0,
      voteCount: 0,
    });

    expect(readRoute(database, 'movies/most-popular')).toEqual({
      movie: {
        title: 'Unknown',
        year: null,
        posterUrl: null,
        popularity: null,
      },
    });
  });

  it.each([
    ['movies/count', { count: 0 }],
    ['movies/average-runtime', { minutes: null }],
    ['movies/average-rating', { rating: null }],
    ['movies/top-rated', { movie: null }],
    ['movies/most-popular', { movie: null }],
    ['movies/best-roi', { movie: null }],
    ['movies/lowest-roi', { movie: null }],
    ['genres/count', { count: 0 }],
    ['genres/dominant', { genre: null }],
    ['genres/best-rated', { genre: null }],
    ['genres/best-weighted-rated', { genre: null }],
    ['countries/most-represented', { country: null }],
  ])('GET %s returns an explicit empty result without data', (route, empty) => {
    expect(readRoute(createDatabase(), route)).toEqual(empty);
  });

  it('falls back to the stored country name when the code is not a valid region', () => {
    const database = createDatabase();
    database.exec(`
      INSERT INTO countries (code, name) VALUES ('not a code', 'Unknownland');
      INSERT INTO movies (id, title, original_title, original_language, overview, collected_at)
        VALUES (1, 'A', 'A', 'en', '', '2026-11-17');
      INSERT INTO production_countries (movie_id, country_code) VALUES (1, 'not a code');
    `);

    expect(readRoute(database, 'countries/most-represented')).toEqual({
      country: { name: 'Unknownland', count: 1 },
    });
  });

  it('excludes movies without a known positive budget from ROI results', () => {
    const database = createDatabase();
    insertMovie(database, {
      id: 1,
      title: 'No budget',
      voteAverage: 0,
      voteCount: 0,
      revenue: 100,
    });

    expect(readRoute(database, 'movies/best-roi')).toEqual({ movie: null });
  });

  it('returns HTTP 500 with the route subject when a query fails', () => {
    const handler = captureHandler(
      () => createDatabase(false),
      'genres/dominant',
    );
    const response = createResponse();
    vi.spyOn(console, 'error').mockImplementation(() => {});

    invokeRoute(handler, response);

    expect(response.status).toHaveBeenCalledWith(500);
    expect(response.json).toHaveBeenCalledWith({
      error: 'Failed to fetch dominant genre',
    });
  });
});
