import type { Meta, StoryObj } from '@storybook/react-vite';
import BestRatedGenreWidget from './BestRatedGenreWidget';

const meta = {
  title: 'Dashboard/Genre le mieux noté',
  component: BestRatedGenreWidget,
  tags: ['autodocs'],
} satisfies Meta<typeof BestRatedGenreWidget>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Nominal: Story = {
  args: {
    state: { status: 'success', genre: 'Animation', rating: 7.41 },
  },
};

export const LongGenreName: Story = {
  args: {
    state: {
      status: 'success',
      genre: 'Science-fiction, fantastique et films d’aventure pour la famille',
      rating: 7.41,
    },
  },
};

export const NoRatedGenre: Story = {
  args: { state: { status: 'empty' } },
};

export const Loading: Story = {
  args: { state: { status: 'loading' } },
};

export const Error: Story = {
  args: { state: { status: 'error' } },
};
