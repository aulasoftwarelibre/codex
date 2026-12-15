import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { type Column, DataTable } from '@/components/ui/data-table'
import { Pagination } from '@/components/ui/pagination'
import { Switch } from '@/components/ui/switch'
import { Who } from '@/components/ui/who'
import { bothThemes } from './both-themes'

const meta = {
  decorators: [bothThemes],
  title: 'UI/DataTable',
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const users = [
  {
    email: 'lucia.romero@example.org',
    id: 'u1',
    loans: 2,
    name: 'Lucía Romero',
  },
  {
    email: 'noelia.vargas@example.org',
    id: 'u2',
    loans: 0,
    name: 'Noelia Vargas',
  },
]
type User = (typeof users)[number]

const person = (user: User) => (
  <Who
    details={[user.email]}
    media={<Avatar name={user.name} size="s" />}
    title={user.name}
  />
)
const columns: Column<User>[] = [
  { cell: person, header: 'Usuario', id: 'user', isRowHeader: true },
  { cell: (user) => user.loans, header: 'Préstamos', id: 'loans' },
  {
    cell: (user) => <Switch label="Socio" of={user.name} variant="bare" />,
    header: 'Socio',
    id: 'member',
  },
]
const card = (user: User) => (
  <>
    <Who
      action={
        <Button size="sm" variant="alt">
          Editar
        </Button>
      }
      details={[user.email]}
      media={<Avatar name={user.name} size="s" />}
      title={user.name}
    />
    <Switch label="Socio" of={user.name} variant="compact" />
  </>
)

/** Cards up to 640 px. */
export const Rows: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <DataTable
        card={card}
        columns={columns}
        empty="Ningún usuario coincide"
        label="Usuarios"
        minWidth={460}
        rows={users}
      />
      <Pagination onChange={() => {}} page={1} pageSize={2} total={86} />
    </div>
  ),
}

export const Empty: Story = {
  render: () => (
    <DataTable
      card={card}
      columns={columns}
      empty="Ningún usuario coincide"
      label="Usuarios"
      rows={[]}
    />
  ),
}

export const LastPage: Story = {
  render: () => <Pagination onChange={() => {}} page={5} total={86} />,
}
