import type { Meta, StoryObj } from '@storybook/react-vite';
import BestWeightedRatedGenreWidget from './BestWeightedRatedGenreWidget';

const meta = {
  title: 'Dashboard/Genre à la meilleure note pondérée',
  component: BestWeightedRatedGenreWidget,
  tags: ['autodocs'],
} satisfies Meta<typeof BestWeightedRatedGenreWidget>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Nominal: Story = {
  args: {
    state: { status: 'success', genre: 'Animation', rating: 7.68 },
  },
};

export const Empty: Story = {
  args: { state: { status: 'empty' } },
};

export const Loading: Story = {
  args: { state: { status: 'loading' } },
};

export const Error: Story = {
  args: { state: { status: 'error' } },
};
