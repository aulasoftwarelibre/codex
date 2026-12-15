import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { SearchField } from '@/components/ui/search-field'
import { bothThemes } from './both-themes'

const meta = {
  component: SearchField,
  decorators: [bothThemes],
  title: 'UI/SearchField',
} satisfies Meta<typeof SearchField>

export default meta
type Story = StoryObj<typeof meta>

export const Variants: Story = {
  args: {
    label: 'Buscar en el catálogo',
    placeholder: 'Busca por título, autor o ISBN',
  },
  render: (args) => (
    <div className="flex w-100 flex-col gap-4">
      <div className="flex">
        <SearchField {...args} variant="header" />
      </div>
      <div className="flex">
        <SearchField label="Buscar libros" placeholder="Título, autor o ISBN" />
      </div>
      <div className="flex">
        <SearchField defaultValue="perl" label="Buscar libros" />
      </div>
    </div>
  ),
}
