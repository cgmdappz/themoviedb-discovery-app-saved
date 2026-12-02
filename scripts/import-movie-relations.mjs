// Fills genres, countries and their movie associations for the movies already
// in the database, using TMDB's `/movie/{id}` details. Safe to run repeatedly.
// Usage: node --env-file=.env scripts/import-movie-relations.mjs [database-path]
import { DatabaseSync } from 'node:sqlite';
import { resolve } from 'node:path';

const apiKey = process.env.TMDB_ACCESS_TOKEN;
if (!apiKey) throw new Error('TMDB_ACCESS_TOKEN is not defined.');

const databasePath = resolve(process.argv[2] ?? 'data/movies.sqlite');
const database = new DatabaseSync(databasePath);
database.exec('PRAGMA foreign_keys = ON;');

async function tmdb(path) {
  const query = new URLSearchParams({ api_key: apiKey, language: 'fr-FR' });
  const response = await fetch(`https://api.themoviedb.org/3${path}?${query}`);
  if (!response.ok) throw new Error(`${path} -> HTTP ${response.status}`);
  return response.json();
}

const movieIds = database
  .prepare('SELECT id FROM movies ORDER BY id')
  .all()
  .map((row) => row.id);

const saveGenre = database.prepare(
  'INSERT INTO genres (id, name) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET name = excluded.name',
);
const saveCountry = database.prepare(
  'INSERT INTO countries (code, name) VALUES (?, ?) ON CONFLICT(code) DO UPDATE SET name = excluded.name',
);
const linkGenre = database.prepare(
  'INSERT OR IGNORE INTO movie_genres (movie_id, genre_id) VALUES (?, ?)',
);
const linkCountry = database.prepare(
  'INSERT OR IGNORE INTO production_countries (movie_id, country_code) VALUES (?, ?)',
);
const clearGenres = database.prepare(
  'DELETE FROM movie_genres WHERE movie_id = ?',
);
const clearCountries = database.prepare(
  'DELETE FROM production_countries WHERE movie_id = ?',
);

let genreLinks = 0;
let countryLinks = 0;
for (const id of movieIds) {
  const details = await tmdb(`/movie/${id}`);
  database.exec('BEGIN');
  try {
    clearGenres.run(id);
    clearCountries.run(id);
    for (const genre of details.genres ?? []) {
      saveGenre.run(genre.id, genre.name);
      linkGenre.run(id, genre.id);
      genreLinks++;
    }
    for (const country of details.production_countries ?? []) {
      saveCountry.run(country.iso_3166_1, country.name);
      linkCountry.run(id, country.iso_3166_1);
      countryLinks++;
    }
    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}
database.close();
console.log(
  `Linked ${genreLinks} genres and ${countryLinks} countries across ${movieIds.length} movies in ${databasePath}`,
);
