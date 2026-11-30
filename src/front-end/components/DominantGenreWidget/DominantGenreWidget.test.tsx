// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import DominantGenreWidget from './DominantGenreWidget';
import {
  Empty,
  Error,
  Loading,
  LongGenreName,
  Nominal,
} from './DominantGenreWidget.stories';

afterEach(cleanup);

describe('DominantGenreWidget stories', () => {
  it('displays the supplied genre, film count and unit', () => {
    // Arrange and act: render the nominal Storybook example.
    render(<DominantGenreWidget {...Nominal.args} />);

    // Assert: show the supplied count without recalculating it.
    expect(
      screen.getByRole('heading', { level: 2, name: 'Genre dominant' }),
    ).toBeTruthy();
    expect(screen.getByText('Drame')).toBeTruthy();
    expect(screen.getByText('322')).toBeTruthy();
    expect(screen.getByText('films')).toBeTruthy();
  });

  it('displays a long genre name in full', () => {
    // Arrange and act: render the long-name Storybook example.
    render(<DominantGenreWidget {...LongGenreName.args} />);

    // Assert: the complete name and supplied count remain available.
    expect(
      screen.getByText(
        'Science-fiction, fantastique et films d’aventure pour la famille',
      ),
    ).toBeTruthy();
    expect(screen.getByText('48')).toBeTruthy();
    expect(screen.getByText('films')).toBeTruthy();
  });

  it.each([
    ['loading', Loading.args, 'status', 'Chargement du genre dominant…'],
    ['empty', Empty.args, 'status', 'Aucun genre connu.'],
    ['error', Error.args, 'alert', 'Le genre dominant n’a pas pu être chargé.'],
  ] as const)(
    'displays the %s state without inventing a genre or count',
    (_name, args, role, message) => {
      // Arrange and act: render the corresponding Storybook state.
      render(<DominantGenreWidget {...args} />);

      // Assert: an accessible message replaces the genre and film count.
      expect(screen.getByRole(role).textContent).toBe(message);
      expect(screen.queryByText('films')).toBeNull();
    },
  );
});
