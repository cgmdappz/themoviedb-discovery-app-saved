// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import BestRatedGenreWidget from './BestRatedGenreWidget';
import {
  Error,
  Loading,
  LongGenreName,
  Nominal,
  NoRatedGenre,
} from './BestRatedGenreWidget.stories';

afterEach(cleanup);

describe('BestRatedGenreWidget stories', () => {
  it('displays the supplied genre, simple average with two decimals and the scale', () => {
    // Arrange and act: render the nominal Storybook example.
    render(<BestRatedGenreWidget {...Nominal.args} />);

    // Assert: heading, averaging method, genre, rating and scale are visible.
    expect(
      screen.getByRole('heading', { level: 2, name: 'Meilleure note' }),
    ).toBeTruthy();
    expect(
      screen.getByText('Moyenne simple, distincte de la note pondérée'),
    ).toBeTruthy();
    expect(screen.getByText('Animation')).toBeTruthy();
    expect(screen.getByText('7,41')).toBeTruthy();
    expect(screen.getByText('/ 10')).toBeTruthy();
  });

  it('displays a long genre name in full', () => {
    // Arrange and act: render the long-name Storybook example.
    render(<BestRatedGenreWidget {...LongGenreName.args} />);

    // Assert: the complete name and rating remain available.
    expect(
      screen.getByText(
        'Science-fiction, fantastique et films d’aventure pour la famille',
      ),
    ).toBeTruthy();
    expect(screen.getByText('7,41')).toBeTruthy();
  });

  it.each([
    [0, '0,00'],
    [7.4, '7,40'],
    [7.409, '7,41'],
  ])('formats the supplied rating %s as %s', (rating, expected) => {
    // Arrange and act: render an actual rating, including zero.
    render(
      <BestRatedGenreWidget
        state={{ status: 'success', genre: 'Animation', rating }}
      />,
    );

    // Assert: the rating is shown with two decimals and the scale.
    expect(screen.getByText(expected)).toBeTruthy();
    expect(screen.getByText('/ 10')).toBeTruthy();
  });

  it.each([
    ['loading', Loading.args, 'status', 'Chargement du genre le mieux noté…'],
    [
      'no rated genre',
      NoRatedGenre.args,
      'status',
      'Aucun genre n’a de note valide.',
    ],
    [
      'error',
      Error.args,
      'alert',
      'Le genre le mieux noté n’a pas pu être chargé.',
    ],
  ] as const)(
    'displays the %s state without inventing a genre or a zero rating',
    (_name, args, role, message) => {
      // Arrange and act: render the corresponding Storybook state.
      render(<BestRatedGenreWidget {...args} />);

      // Assert: an accessible message replaces the genre, rating and scale.
      expect(screen.getByRole(role).textContent).toBe(message);
      expect(screen.queryByText('0,00')).toBeNull();
      expect(screen.queryByText('/ 10')).toBeNull();
    },
  );
});
