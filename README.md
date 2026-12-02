# themoviedb-discovery-app

Application web de découverte de films qui s'appuie sur l'API de [The Movie Database (TMDB)](https://www.themoviedb.org/). Elle affiche les films populaires en France et permet de consulter leur fiche détaillée.

## Fonctionnalités

- Liste des films populaires, avec pagination et paramètres de langue et de région.
- Fiche détaillée pour chaque film.
- Pages « À propos » et « Page introuvable ».
- Thème clair ou sombre, conservé dans le navigateur.
- API Express intermédiaire pour appeler TMDB sans exposer le jeton dans le navigateur.

Les paramètres par défaut sont la langue `fr-FR`, la région `FR` et la première page.

## Prérequis

- Node.js 24.5 ou supérieur dans la version 24 (version indiquée dans `.nvmrc`).
- npm.
- Un jeton d'accès à l'API TMDB. Vous pouvez en obtenir un depuis les paramètres de votre compte TMDB, dans la section API.

## Installation et démarrage

1. Installez les dépendances :

   ```sh
   npm install
   ```

2. Créez un fichier `.env` à la racine du projet et ajoutez votre jeton d'accès :

   ```dotenv
   TMDB_ACCESS_TOKEN=votre_jeton_d_acces_tmdb
   ```

   Gardez ce jeton privé et ne le publiez pas dans le dépôt.

3. Démarrez le serveur et l'application :

   ```sh
   npm run dev
   ```

4. Ouvrez [http://localhost:5173](http://localhost:5173).

Le serveur Express écoute sur le port `3000` : c'est uniquement l'API, sans interface. Vite sert l'interface sur le port `5173` (`strictPort`, il échoue plutôt que de changer de port) et transmet les requêtes `/api` au serveur Express. Dans un Codespace ou un dev container, le port 5173 est ouvert automatiquement dans le navigateur et le port 3000 reste silencieux.
Le serveur utilise les variables `HTTP_PROXY`, `HTTPS_PROXY` et `NO_PROXY` si
elles sont définies, pour permettre l'accès à TMDB derrière un proxy réseau.

## Storybook

Storybook permet de développer et valider les composants frontend isolément,
dans leurs différents états, sans lancer l'API TMDB.

```sh
npm run storybook
```

Ouvrez [http://localhost:6006](http://localhost:6006). La story
`Interface/ThemeToggle` montre ses variantes de thème clair et sombre.
Pour documenter un futur widget, ajoutez un fichier `*.stories.tsx` à côté du
composant, décrivez ses propriétés dans `args` et créez une story pour chaque
état pertinent. Les stories sont découvertes automatiquement dans
`src/front-end`.

Pour générer le site statique de Storybook :

```sh
npm run build-storybook
```

## Création de la base de données

Après l'installation des dépendances, créez et initialisez la base SQLite avec le CLI du backend :

```sh
npx tsx src/back-end/backend-cli.ts create-database
```

Par défaut, le fichier `data/movies.sqlite` est créé avec le schéma nécessaire. Pour choisir un autre emplacement, utilisez l'option `--path` :

```sh
npx tsx src/back-end/backend-cli.ts create-database --path ./data/ma-base.sqlite
```

La commande initialise le schéma sans supprimer les données d'une base existante.

### Widget « Durée moyenne »

Dans Storybook, `Dashboard/Durée moyenne` présente les états nominal, chargement, absence de données et erreur. Le composant `AverageMovieDurationWidget` reçoit la propriété `state` : `loading`, `error`, `empty` ou `success` avec `minutes`. Pour `success`, fournir la moyenne en minutes calculée à partir des durées strictement positives ; utiliser `empty` quand aucune durée valide n'est disponible, et non une valeur zéro.

### Widget « Note moyenne »

Dans Storybook, `Dashboard/Note moyenne` présente les états nominal, chargement, absence de notes et erreur. Le composant `AverageMovieRatingWidget` reçoit la propriété `state` : `loading`, `error`, `empty` ou `success` avec `rating`. Pour `success`, fournir la moyenne arithmétique simple, non pondérée, des notes connues de l'ensemble du catalogue, sur 10, et non celle d'une seule page. Utiliser `empty` en l'absence de notes ; une note de zéro reste une valeur connue.

### Widget « Pays le plus représenté »

Dans Storybook, `Dashboard/Pays le plus représenté` présente les états nominal, nom long, chargement, absence de pays connu et erreur. Le composant `MostRepresentedCountryWidget` reçoit la propriété `state` : `loading`, `error`, `empty` ou `success` avec `country` (nom du pays) et `count` (nombre de films distincts). Le pays et le nombre sont calculés par la source des données ; le composant ne recompte pas les associations.

### Widget « Film le plus populaire »

Dans Storybook, `Dashboard/Film le plus populaire` présente les états nominal, affiche absente, popularité inconnue, titre long, chargement, absence de film et erreur. Le composant `MostPopularMovieWidget` reçoit `state` : `loading`, `error`, `empty` ou `success` avec `movie`. Le film fourni contient `title`, `year` (ou `null`), `posterUrl` (ou `null`) et `popularity` (indice TMDB ou `null`). Le composant affiche cet indice avec deux décimales ; il ne sélectionne pas le film et ne transforme pas l'indice en note ou en nombre de votes.

### Widget « Film au meilleur ROI »

Dans Storybook, `Dashboard/Film au meilleur ROI` présente les états nominal, affiche absente, ROI inconnu, chargement, absence de film éligible et erreur. `BestRoiMovieWidget` reçoit `state` : `loading`, `error`, `empty` ou `success` avec `movie` contenant `title`, `year` (ou `null`), `posterUrl` (ou `null`) et `roi` (pourcentage déjà calculé ou `null`). Le composant affiche le résultat à deux décimales ; il ne calcule pas le ROI et ne classe pas les films.

La règle validée pour une future source de données réelles est `ROI = (recettes - budget) / budget × 100`. Un film est éligible si son budget est connu et strictement positif et si ses recettes sont connues et supérieures ou égales à zéro. Un budget nul ou inconnu, ou des recettes inconnues ou négatives, excluent le film. Cette règle est implémentée côté API (`/api/dashboard/movies/best-roi` et `lowest-roi`).

### Widget « Film au plus faible ROI »

Dans Storybook, `Dashboard/Film au plus faible ROI` présente les états ROI négatif, zéro, inconnu, affiche absente, chargement, absence de film éligible et erreur. `LowestRoiMovieWidget` utilise le même contrat `state` et la même règle validée que le widget au meilleur ROI : la source fournit le film et le ROI en pourcentage, ou `null` si la valeur est inconnue. Le composant conserve le signe, ne calcule pas le ROI et ne classe pas les films.

### Widget « Genres représentés »

Dans Storybook, `Dashboard/Genres représentés` présente les états nominal, zéro genre, nombre inconnu, chargement et erreur. `RepresentedGenresWidget` reçoit `state` : `loading`, `error`, `empty` pour un nombre inconnu, ou `success` avec `count`, un nombre entier non négatif de genres distincts fourni par la source. Zéro est une valeur connue ; le composant ne compte pas les associations film-genre.

### Widget « Genre dominant »

Dans Storybook, `Dashboard/Genre dominant` présente les états nominal (Drame, 322 films), nom long, chargement, absence de genre connu et erreur. Le composant `DominantGenreWidget` reçoit la propriété `state` : `loading`, `error`, `empty` ou `success` avec `genre` (nom du genre) et `count` (nombre de films distincts). Le genre et le nombre sont calculés par la source des données ; le composant affiche le résultat fourni, sans recompter les films multigenres.

### Widget « Meilleure note »

Dans Storybook, `Dashboard/Genre le mieux noté` présente les états nominal (Animation, 7,41 / 10), nom long, aucun genre noté, chargement et erreur. Le composant `BestRatedGenreWidget` reçoit la propriété `state` : `loading`, `error`, `empty` ou `success` avec `genre` (nom du genre) et `rating` (note moyenne sur 10). Pour `success`, fournir la moyenne simple, non pondérée, des notes valides du genre, distincte de la note pondérée ; le composant l'affiche avec deux décimales et l'échelle / 10. Utiliser `empty` lorsqu'aucun genre n'a de note valide : un genre sans note n'est jamais affiché comme noté zéro, alors qu'une moyenne de zéro calculée reste une valeur connue.

### Widget « Meilleure note pondérée »

Dans Storybook, `Dashboard/Genre à la meilleure note pondérée` présente les états nominal (Animation, 7,68 / 10), aucun résultat, chargement et erreur. Le composant `BestWeightedRatedGenreWidget` reçoit la propriété `state` : `loading`, `error`, `empty` (aucun genre n'a de résultat) ou `success` avec `genre` (nom du genre) et `rating` (note pondérée sur 10, affichée avec deux décimales). Le composant n'applique aucune pondération : il affiche la valeur calculée par la source, distincte de la moyenne simple du widget « Meilleure note ».

**Formule de pondération validée.** La note pondérée d'un genre est la moyenne des `vote_average` de ses films pondérée par leur `vote_count` : `Σ(vote_average × vote_count) / Σ(vote_count)`. Seuls les films avec une note connue et au moins un vote (`vote_count > 0`) sont pris en compte ; un genre sans film éligible n'est pas classé. Aucun seuil minimal de votes ni moyenne de référence n'est appliqué. En cas d'égalité, le genre est départagé par ordre alphabétique. Cette formule est implémentée côté API (`/api/dashboard/genres/best-weighted-rated`), jamais dans le composant.

## Page du tableau de bord

La page `/dashboard` ([MovieDashboardPage](src/front-end/pages/MovieDashboardPage/MovieDashboardPage.tsx)) intègre les 12 widgets, répartis en quatre groupes : Catalogue, Films remarquables, Genres et Pays. Chaque widget charge sa propre ressource `/api/dashboard/*` et gère ses états (chargement, erreur, absence de résultat) : un widget lent ou en erreur n'affecte pas les autres. Les widgets n'ont pas d'interaction entre eux. Les films s'ajoutent avec `import-movies` (section suivante). Les genres et les pays des films s'ajoutent ensuite avec `npm run import:relations` : le script lit les films en base, interroge TMDB (`/movie/{id}`, clé dans `TMDB_ACCESS_TOKEN`) et remplit `genres`, `countries`, `movie_genres` et `production_countries`. Il peut être relancé sans doublon. Sans cette étape, les widgets de genres et de pays restent vides.

## Import des films depuis un fichier CSV

La commande `import-movies` insère ou actualise les films à partir d'un CSV.
Les colonnes obligatoires sont `id`, `title`, `original_title`,
`original_language`, `overview`, `release_date`, `popularity`, `vote_average`,
`vote_count`, `poster_path`, `backdrop_path`, `runtime_minutes`, `budget`,
`revenue` et `collected_at`. L'ordre des colonnes est libre et les champs
facultatifs peuvent rester vides. Les valeurs vides sont importées comme
inconnues ; une durée, un budget ou une recette égaux à zéro sont également
considérés comme inconnus. `release_year` est généré par SQLite.

Un exemple est disponible dans [data/movies.csv](data/movies.csv).

```sh
npx tsx src/back-end/backend-cli.ts import-movies ./data/movies.csv
npx tsx src/back-end/backend-cli.ts import-movies ./data/movies.csv --path ./data/custom-movies.sqlite
```

Le fichier est validé avant l'ouverture de la base et l'import est transactionnel.

## API locale

| Méthode | Route                         | Description                                                       |
| ------- | ----------------------------- | ----------------------------------------------------------------- |
| `GET`   | `/api/health`                 | Vérifie que le serveur répond.                                    |
| `GET`   | `/api/dashboard/movies/count` | Renvoie le nombre de films enregistrés dans la base SQLite.       |
| `GET`   | `/api/dashboard/*`            | Statistiques du tableau de bord (voir ci-dessous).                |
| `GET`   | `/api/movies/popular`         | Renvoie les films populaires.                                     |
| `GET`   | `/api/movies/:id`             | Renvoie les détails du film correspondant à son identifiant TMDB. |

Routes `/api/dashboard/*`, calculées par SQL sur la base SQLite. Une note est valide si `vote_average` est connu et `vote_count > 0` ; un résultat absent est renvoyé explicitement (`null`) et non comme zéro.

| Route                                  | Réponse                                                                                  |
| -------------------------------------- | ---------------------------------------------------------------------------------------- |
| `movies/count`                         | `{ count }`                                                                              |
| `movies/average-runtime`               | `{ minutes }` : durée moyenne des durées connues, ou `null`                              |
| `movies/average-rating`                | `{ rating }` : moyenne simple des notes valides, ou `null`                               |
| `movies/top-rated`                     | `{ movie }` avec `title`, `year`, `posterUrl`, `rating`, ou `null`                       |
| `movies/most-popular`                  | `{ movie }` avec `title`, `year`, `posterUrl`, `popularity`, ou `null`                   |
| `movies/best-roi`, `movies/lowest-roi` | `{ movie }` avec `title`, `year`, `posterUrl`, `roi` (règle de ROI ci-dessus), ou `null` |
| `genres/count`                         | `{ count }` : genres distincts associés à au moins un film                               |
| `genres/dominant`                      | `{ genre: { name, count } }` ou `null`                                                   |
| `genres/best-rated`                    | `{ genre: { name, rating } }` : moyenne simple, ou `null`                                |
| `genres/best-weighted-rated`           | `{ genre: { name, rating } }` : formule pondérée validée, ou `null`                      |
| `countries/most-represented`           | `{ country: { name, count } }` ou `null`                                                 |

Les routes des films acceptent les paramètres `language`, `page` et `region`. Exemple :

```text
/api/movies/popular?language=fr-FR&page=1&region=FR
```

## Vérifications

```sh
npm test          # Lance les tests avec la couverture
npm run test:verbose
npm run lint      # Vérifie le code
npm run fmt:check # Vérifie le formatage
```

La configuration de couverture des tests exige 100 % pour les instructions, branches, fonctions et lignes.
