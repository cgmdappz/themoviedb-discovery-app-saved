import type { Meta, StoryObj } from '@storybook/react-vite';
import DominantGenreWidget from './DominantGenreWidget';

const meta = {
  title: 'Dashboard/Genre dominant',
  component: DominantGenreWidget,
  tags: ['autodocs'],
} satisfies Meta<typeof DominantGenreWidget>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Nominal: Story = {
  args: {
    state: { status: 'success', genre: 'Drame', count: 322 },
  },
};

export const LongGenreName: Story = {
  args: {
    state: {
      status: 'success',
      genre: 'Science-fiction, fantastique et films d’aventure pour la famille',
      count: 48,
    },
  },
};

export const Loading: Story = {
  args: { state: { status: 'loading' } },
};

export const Empty: Story = {
  args: { state: { status: 'empty' } },
};

export const Error: Story = {
  args: { state: { status: 'error' } },
};
