// @vitest-environment jsdom

import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import MovieDashboardPage from './MovieDashboardPage';

const baseMovie = { year: 2020, posterUrl: null };

const nominalPayloads: Record<string, unknown> = {
  '/api/dashboard/movies/count': { count: 42 },
  '/api/dashboard/movies/average-runtime': { minutes: 105 },
  '/api/dashboard/movies/average-rating': { rating: 6.78 },
  '/api/dashboard/movies/top-rated': {
    movie: { ...baseMovie, title: 'Film mieux noté', rating: 9.1 },
  },
  '/api/dashboard/movies/most-popular': {
    movie: {
      title: 'Film populaire',
      year: null,
      posterUrl: 'https://image.tmdb.org/t/p/w342/p.jpg',
      popularity: 123.4,
    },
  },
  '/api/dashboard/movies/best-roi': {
    movie: { ...baseMovie, title: 'Film rentable', roi: 250 },
  },
  '/api/dashboard/movies/lowest-roi': {
    movie: { ...baseMovie, title: 'Film déficitaire', roi: null },
  },
  '/api/dashboard/genres/count': { count: 19 },
  '/api/dashboard/genres/dominant': { genre: { name: 'Drame', count: 322 } },
  '/api/dashboard/genres/best-rated': {
    genre: { name: 'Animation', rating: 7.41 },
  },
  '/api/dashboard/genres/best-weighted-rated': {
    genre: { name: 'Western', rating: 7.68 },
  },
  '/api/dashboard/countries/most-represented': {
    country: { name: 'France', count: 150 },
  },
};

const emptyPayloads: Record<string, unknown> = {
  '/api/dashboard/movies/count': { count: 0 },
  '/api/dashboard/movies/average-runtime': { minutes: null },
  '/api/dashboard/movies/average-rating': { rating: null },
  '/api/dashboard/movies/top-rated': { movie: null },
  '/api/dashboard/movies/most-popular': { movie: null },
  '/api/dashboard/movies/best-roi': { movie: null },
  '/api/dashboard/movies/lowest-roi': { movie: null },
  '/api/dashboard/genres/count': { count: 0 },
  '/api/dashboard/genres/dominant': { genre: null },
  '/api/dashboard/genres/best-rated': { genre: null },
  '/api/dashboard/genres/best-weighted-rated': { genre: null },
  '/api/dashboard/countries/most-represented': { country: null },
};

const widgetTitles = {
  Catalogue: ['Films en base', 'Durée moyenne', 'Note moyenne'],
  'Films remarquables': [
    'Film le mieux noté',
    'Film le plus populaire',
    'Film au meilleur retour sur investissement',
    'Film au plus faible retour sur investissement',
  ],
  Genres: [
    'Genres représentés',
    'Genre dominant',
    'Meilleure note',
    'Meilleure note pondérée',
  ],
  Pays: ['Pays le plus représenté'],
};

type Response = unknown | 'pending' | 'http-error' | 'network-error';

/** Routes each widget request to its own response so widgets can be tested independently. */
function stubApi(
  payloads: Record<string, unknown>,
  overrides: Record<string, Response> = {},
) {
  const responses: Record<string, Response> = { ...payloads, ...overrides };
  const fetchMock = vi.fn((url: string) => {
    const response = responses[url];
    if (response === 'pending') return new Promise(() => {});
    if (response === 'network-error') {
      return Promise.reject(new Error('Network failed'));
    }
    if (response === 'http-error') {
      return Promise.resolve({ ok: false, status: 500, json: vi.fn() });
    }
    return Promise.resolve({
      ok: true,
      json: vi.fn().mockResolvedValue(response),
    });
  });
  vi.stubGlobal('fetch', fetchMock);
  vi.spyOn(console, 'error').mockImplementation(() => {});
  return fetchMock;
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/dashboard']}>
      <MovieDashboardPage />
    </MemoryRouter>,
  );
}

function widget(name: string) {
  return screen.getByRole('article', { name });
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('MovieDashboardPage layout', () => {
  it('shows every widget in its group while the data is loading', () => {
    // Arrange: keep every API response pending.
    stubApi(
      nominalPayloads,
      Object.fromEntries(
        Object.keys(nominalPayloads).map((url) => [url, 'pending']),
      ),
    );

    // Act
    renderPage();

    // Assert: the title and the 12 widgets are visible, grouped in four regions.
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Tableau de bord des films',
      }),
    ).toBeTruthy();
    for (const [group, titles] of Object.entries(widgetTitles)) {
      const region = screen.getByRole('region', { name: group });
      expect(within(region).getAllByRole('article')).toHaveLength(
        titles.length,
      );
      for (const title of titles) {
        expect(
          within(region).getByRole('article', { name: title }),
        ).toBeTruthy();
      }
    }
    expect(screen.getAllByRole('status')).toHaveLength(12);
  });

  it('requests every dashboard resource once', async () => {
    // Arrange
    const fetchMock = stubApi(nominalPayloads);

    // Act
    renderPage();
    await screen.findByText('Drame');

    // Assert: each widget fetches its own endpoint.
    expect(fetchMock.mock.calls.map(([url]) => url).sort()).toEqual(
      Object.keys(nominalPayloads).sort(),
    );
  });
});

describe('MovieDashboardPage data', () => {
  it('shows the value provided by each widget endpoint', async () => {
    // Arrange
    stubApi(nominalPayloads);

    // Act
    renderPage();

    // Assert: every widget replaces its loading state with the fetched value.
    expect(await screen.findByText('Drame')).toBeTruthy();
    expect(within(widget('Films en base')).getByText('42')).toBeTruthy();
    expect(within(widget('Durée moyenne')).getByText('105')).toBeTruthy();
    expect(within(widget('Note moyenne')).getByText('6,78')).toBeTruthy();
    expect(
      within(widget('Film le mieux noté')).getByText('Film mieux noté'),
    ).toBeTruthy();
    expect(
      within(widget('Film le plus populaire')).getByText('Film populaire'),
    ).toBeTruthy();
    expect(
      within(widget('Film au meilleur retour sur investissement')).getByText(
        'Film rentable',
      ),
    ).toBeTruthy();
    expect(
      within(widget('Film au plus faible retour sur investissement')).getByText(
        'Film déficitaire',
      ),
    ).toBeTruthy();
    expect(within(widget('Genres représentés')).getByText('19')).toBeTruthy();
    expect(within(widget('Genre dominant')).getByText('322')).toBeTruthy();
    expect(
      within(widget('Meilleure note')).getByText('Animation'),
    ).toBeTruthy();
    expect(within(widget('Meilleure note')).getByText('7,41')).toBeTruthy();
    expect(
      within(widget('Meilleure note pondérée')).getByText('Western'),
    ).toBeTruthy();
    expect(
      within(widget('Meilleure note pondérée')).getByText('7,68'),
    ).toBeTruthy();
    expect(
      within(widget('Pays le plus représenté')).getByText('France'),
    ).toBeTruthy();
    expect(document.querySelector('[aria-busy="true"]')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('shows an explicit empty state in every widget when the catalogue has no data', async () => {
    // Arrange
    stubApi(emptyPayloads);

    // Act
    renderPage();

    // Assert: no widget stays loading, fails or invents a value.
    expect(await screen.findByText('Aucun genre connu.')).toBeTruthy();
    await waitFor(() =>
      expect(document.querySelector('[aria-busy="true"]')).toBeNull(),
    );
    expect(screen.queryByRole('alert')).toBeNull();
    // Zero genres is a known value, so only the 11 other widgets show a status.
    expect(screen.getAllByRole('status')).toHaveLength(11);
    expect(within(widget('Genres représentés')).getByText('0')).toBeTruthy();
  });
});

describe('MovieDashboardPage widget independence', () => {
  it.each([
    ['an HTTP failure', 'http-error'],
    ['a network failure', 'network-error'],
  ] as const)(
    'keeps the other widgets working after %s on one widget',
    async (_scenario, failure) => {
      // Arrange: only the dominant genre request fails.
      stubApi(nominalPayloads, { '/api/dashboard/genres/dominant': failure });

      // Act
      renderPage();

      // Assert: the failing widget reports it, the others display their data.
      expect(
        (
          await within(
            await screen.findByRole('article', { name: 'Genre dominant' }),
          ).findByRole('alert')
        ).textContent,
      ).toBe('Le genre dominant n’a pas pu être chargé.');
      expect(
        await within(widget('Films en base')).findByText('42'),
      ).toBeTruthy();
      expect(
        await within(widget('Pays le plus représenté')).findByText('France'),
      ).toBeTruthy();
      expect(screen.getAllByRole('alert')).toHaveLength(1);
      expect(console.error).toHaveBeenCalledOnce();
    },
  );

  it('keeps displaying loaded widgets while another one is still loading', async () => {
    // Arrange: the average rating request never completes.
    stubApi(nominalPayloads, {
      '/api/dashboard/movies/average-rating': 'pending',
    });

    // Act
    renderPage();

    // Assert: only that widget stays in its loading state.
    expect(await within(widget('Films en base')).findByText('42')).toBeTruthy();
    expect(within(widget('Note moyenne')).getByRole('status').textContent).toBe(
      'Chargement de la note moyenne…',
    );
    expect(document.querySelectorAll('[aria-busy="true"]')).toHaveLength(1);
  });

  it('ignores responses that arrive after the page was left', async () => {
    // Arrange: one request succeeds and another fails, both only after unmounting.
    let resolveGenre: (value: unknown) => void = () => {};
    let rejectCount: (reason: Error) => void = () => {};
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string) => {
        if (url === '/api/dashboard/genres/dominant') {
          return new Promise((resolve) => {
            resolveGenre = resolve;
          });
        }
        if (url === '/api/dashboard/movies/count') {
          return new Promise((_resolve, reject) => {
            rejectCount = reject;
          });
        }
        return new Promise(() => {});
      }),
    );
    vi.spyOn(console, 'error').mockImplementation(() => {});

    // Act: leave the page, then let both requests settle.
    const { unmount } = renderPage();
    unmount();
    resolveGenre({
      ok: true,
      json: vi
        .fn()
        .mockResolvedValue(nominalPayloads['/api/dashboard/genres/dominant']),
    });
    rejectCount(new Error('Network failed'));
    await new Promise((resolve) => setTimeout(resolve, 0));

    // Assert: nothing is logged for the unmounted page.
    expect(console.error).not.toHaveBeenCalled();
  });

  it.each([
    [
      'Films en base',
      '/api/dashboard/movies/count',
      [null, {}, { count: '2' }, { count: 1.5 }, { count: -1 }],
    ],
    [
      'Durée moyenne',
      '/api/dashboard/movies/average-runtime',
      [{ minutes: '90' }, { minutes: Number.NaN }],
    ],
    [
      'Note moyenne',
      '/api/dashboard/movies/average-rating',
      [{ rating: 'good' }],
    ],
    [
      'Film le mieux noté',
      '/api/dashboard/movies/top-rated',
      [
        { movie: 'x' },
        { movie: { ...baseMovie, title: '', rating: 9 } },
        { movie: { ...baseMovie, title: 'A', rating: null } },
        { movie: { title: 'A', year: -1, posterUrl: null, rating: 9 } },
      ],
    ],
    [
      'Film le plus populaire',
      '/api/dashboard/movies/most-popular',
      [
        { movie: { ...baseMovie, title: 'A', popularity: 'high' } },
        { movie: { ...baseMovie, title: 'A', posterUrl: '', popularity: 1 } },
      ],
    ],
    [
      'Film au meilleur retour sur investissement',
      '/api/dashboard/movies/best-roi',
      [{ movie: { ...baseMovie, title: 'A', roi: 'x' } }],
    ],
    [
      'Film au plus faible retour sur investissement',
      '/api/dashboard/movies/lowest-roi',
      [{ movie: { ...baseMovie, title: 'A', roi: 'x' } }],
    ],
    ['Genres représentés', '/api/dashboard/genres/count', [{ count: -1 }]],
    [
      'Genre dominant',
      '/api/dashboard/genres/dominant',
      [
        { genre: 'x' },
        { genre: { name: '', count: 1 } },
        { genre: { name: 'A', count: 1.5 } },
      ],
    ],
    [
      'Meilleure note',
      '/api/dashboard/genres/best-rated',
      [{ genre: { name: 'A', rating: 'x' } }],
    ],
    [
      'Meilleure note pondérée',
      '/api/dashboard/genres/best-weighted-rated',
      [{ genre: { name: 'A', rating: null } }],
    ],
    [
      'Pays le plus représenté',
      '/api/dashboard/countries/most-represented',
      [
        { country: { name: 'A', count: 'x' } },
        { country: { name: 5, count: 1 } },
      ],
    ],
  ] as const)(
    'shows the error state of "%s" for a malformed response',
    async (title, url, malformedResponses) => {
      for (const malformed of malformedResponses) {
        // Arrange: only this widget receives invalid data.
        stubApi(nominalPayloads, { [url]: malformed });

        // Act
        renderPage();

        // Assert: invalid API data is surfaced as an error, not as a value.
        expect(await within(widget(title)).findByRole('alert')).toBeTruthy();
        expect(screen.getAllByRole('alert')).toHaveLength(1);
        cleanup();
      }
    },
  );
});
