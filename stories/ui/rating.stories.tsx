import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { Rating, ScoreSpread, Stars } from '@/components/ui/rating'
import { bothThemes } from './both-themes'

const meta = {
  args: { average: 4.5, reviews: 12 },
  component: Rating,
  decorators: [bothThemes],
  title: 'UI/Rating',
} satisfies Meta<typeof Rating>

export default meta
type Story = StoryObj<typeof meta>

export const Small: Story = {}

export const Medium: Story = { args: { average: 4.3, reviews: 6, size: 'md' } }

export const Large: Story = { args: { reviewsHref: '#', size: 'lg' } }

export const WithoutReviews: Story = {
  args: { average: 0, reviews: 0 },
  render: (args) => (
    <div className="flex gap-6">
      <Rating {...args} />
      <Rating {...args} size="md" />
      <Rating {...args} size="lg" />
    </div>
  ),
}

export const OnlyStars: Story = {
  render: () => (
    <div className="flex flex-col gap-2">
      {[1, 2, 3, 4, 5].map((value) => (
        <Stars key={value} value={value} />
      ))}
    </div>
  ),
}

export const Spread: Story = {
  render: () => (
    <div className="flex flex-col gap-8">
      <ScoreSpread
        counts={[
          { reviews: 8, score: 5 },
          { reviews: 2, score: 4 },
          { reviews: 2, score: 3 },
        ]}
      />
      <ScoreSpread counts={[]} />
    </div>
  ),
}
