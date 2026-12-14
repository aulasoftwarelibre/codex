import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { ScoreInput } from '@/components/ui/score-input'
import { FormResponse } from '@/lib/zod/form-response'
import { bothThemes } from './both-themes'

const meta = {
  component: ScoreInput,
  decorators: [bothThemes],
  title: 'UI/ScoreInput',
} satisfies Meta<typeof ScoreInput>

export default meta
type Story = StoryObj<typeof meta>

export const States: Story = {
  args: { label: 'Valoración' },
  render: (args) => (
    <div className="flex flex-col gap-4">
      <ScoreInput {...args} defaultValue={4} />
      <ScoreInput {...args} hideLabel />
      <ScoreInput
        {...args}
        name="score"
        state={FormResponse.custom(['score'], 'Elige de 1 a 5 estrellas.', {})}
      />
    </div>
  ),
}
