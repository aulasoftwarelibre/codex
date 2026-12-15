import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { ShowMore } from '@/components/ui/show-more'
import { bothThemes } from './both-themes'

const items = ['Uno', 'Dos', 'Tres', 'Cuatro', 'Cinco']

const meta = {
  args: {
    children: (shown: readonly string[]) => (
      <ul>
        {shown.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    ),
    first: 3,
    items,
    label: (hidden: number, _total: number) => `Ver los ${hidden} restantes`,
  },
  component: ShowMore<string>,
  decorators: [bothThemes],
  title: 'UI/ShowMore',
} satisfies Meta<typeof ShowMore<string>>

export default meta
type Story = StoryObj<typeof meta>

export const AsButton: Story = {
  render: (args) => (
    <div className="flex flex-col gap-3">
      <ShowMore {...args} />
    </div>
  ),
}

export const AsLink: Story = {
  args: { label: (_, total) => `Ver los ${total}`, variant: 'link' },
  render: (args) => (
    <div className="flex flex-col gap-3">
      <ShowMore {...args} />
    </div>
  ),
}
