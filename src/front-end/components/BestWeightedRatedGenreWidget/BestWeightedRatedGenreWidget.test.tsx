// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import BestWeightedRatedGenreWidget from './BestWeightedRatedGenreWidget';
import {
  Empty,
  Error,
  Loading,
  Nominal,
} from './BestWeightedRatedGenreWidget.stories';

afterEach(cleanup);

describe('BestWeightedRatedGenreWidget stories', () => {
  it('displays the supplied genre and weighted rating with two decimals and the scale', () => {
    // Arrange and act: render the nominal Storybook example.
    render(<BestWeightedRatedGenreWidget {...Nominal.args} />);

    // Assert: label, genre, supplied value and scale are visible.
    expect(
      screen.getByRole('heading', {
        level: 2,
        name: 'Meilleure note pondérée',
      }),
    ).toBeTruthy();
    expect(screen.getByText('Animation')).toBeTruthy();
    expect(screen.getByText('7,68')).toBeTruthy();
    expect(screen.getByText('/ 10')).toBeTruthy();
  });

  it.each([
    [7.6, '7,60'],
    [7.684, '7,68'],
  ])('formats the supplied rating %s as %s', (rating, expected) => {
    // Arrange and act: render a rating that needs formatting.
    render(
      <BestWeightedRatedGenreWidget
        state={{ status: 'success', genre: 'Animation', rating }}
      />,
    );

    // Assert: the supplied value is only formatted, never recomputed.
    expect(screen.getByText(expected)).toBeTruthy();
  });

  it.each([
    [
      'loading',
      Loading.args,
      'status',
      'Chargement du genre le mieux noté (pondéré)…',
    ],
    ['empty', Empty.args, 'status', 'Aucun genre n’a de note pondérée.'],
    [
      'error',
      Error.args,
      'alert',
      'Le genre le mieux noté (pondéré) n’a pas pu être chargé.',
    ],
  ] as const)(
    'displays the %s state without inventing a genre or rating',
    (_name, args, role, message) => {
      // Arrange and act: render the corresponding Storybook state.
      render(<BestWeightedRatedGenreWidget {...args} />);

      // Assert: an accessible message replaces the genre, rating and scale.
      expect(screen.getByRole(role).textContent).toBe(message);
      expect(screen.queryByText('0,00')).toBeNull();
      expect(screen.queryByText('/ 10')).toBeNull();
    },
  );
});
