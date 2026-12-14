import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { useState } from 'react'

import {
  FilterList,
  Filters,
  SegmentedFilter,
  SegmentedLinks,
  SegmentedRadioGroup,
} from '@/components/ui/segmented'
import { bothThemes } from './both-themes'

const meta = {
  decorators: [bothThemes],
  title: 'UI/Segmented',
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const status = [
  { count: 512, id: 'all', label: 'Todos' },
  { count: 477, id: 'available', label: 'Disponibles' },
  { count: 31, id: 'loaned', label: 'Prestados' },
  { count: 4, id: 'withdrawn', label: 'De baja' },
]
const scores = [
  { count: 36, icon: 'star', id: '0', label: 'Cualquiera' },
  { count: 18, icon: 'star', id: '4', label: '4 o más' },
  { count: 7, icon: 'star', id: '4.5', label: '4,5 o más' },
] as const

function FilterExample() {
  const [value, setValue] = useState('all')

  return (
    <SegmentedFilter
      label="Estado"
      onChange={setValue}
      options={status}
      value={value}
    />
  )
}

function ListExample() {
  const [value, setValue] = useState('all')
  const [score, setScore] = useState<(typeof scores)[number]['id']>('0')

  return (
    <Filters>
      <FilterList
        label="Estado"
        onChange={setValue}
        options={status}
        value={value}
      />
      <FilterList
        label="Valoración"
        onChange={setScore}
        options={scores}
        value={score}
      />
    </Filters>
  )
}

export const AsLinks: Story = {
  render: () => (
    <SegmentedLinks
      current="#books"
      items={[
        { href: '#books', label: 'Libros' },
        { href: '#users', label: 'Usuarios' },
        { href: '#loans', label: 'Préstamos' },
      ]}
      label="Secciones de gestión"
    />
  ),
}

export const AsFilters: Story = { render: () => <FilterExample /> }

export const AsRadioGroup: Story = {
  render: () => (
    <SegmentedRadioGroup
      defaultValue="system"
      label="Tema"
      name="theme"
      options={[
        { id: 'system', label: 'Sistema' },
        { id: 'light', label: 'Claro' },
        { id: 'dark', label: 'Oscuro' },
      ]}
    />
  ),
}

/** A column on computers, a line that slides on phones. */
export const FilterLists: Story = { render: () => <ListExample /> }
