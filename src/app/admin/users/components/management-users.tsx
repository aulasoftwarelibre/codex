'use client'

import { useRouter } from 'next/navigation'
import { type ReactNode, useOptimistic, useState, useTransition } from 'react'
import { useDebouncedCallback } from 'use-debounce'

import { ManagementFrame } from '@/app/admin/components/management-frame'
import { UserPanel } from '@/app/admin/users/components/user-panel'
import { Avatar } from '@/components/ui/avatar'
import { Button, LinkButton } from '@/components/ui/button'
import { type Column, DataTable } from '@/components/ui/data-table'
import { Icon } from '@/components/ui/icon'
import { Pagination } from '@/components/ui/pagination'
import { RoleLabels } from '@/components/ui/role-labels'
import { SearchField } from '@/components/ui/search-field'
import { SegmentedFilter } from '@/components/ui/segmented'
import { PanelLayout } from '@/components/ui/side-panel'
import { Switch } from '@/components/ui/switch'
import { Muted } from '@/components/ui/text'
import { Who } from '@/components/ui/who'
import {
  MANAGEMENT_USERS_PAGE_SIZE,
  type ManagementUserRole,
  type ManagementUsersRequest,
} from '@/core/user/dto/requests/management-users.request'
import type {
  ManagementUser,
  ManagementUserDetails,
  ManagementUsersResponse,
} from '@/core/user/dto/responses/management-users.response'
import { enableUser } from '@/core/user/infrastructure/actions/enable-user'
import { pluralize } from '@/lib/utils/pluralize'

const MONTHS = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
]

const registration = (date: Date) => {
  const [day, month, year] = new Intl.DateTimeFormat('es-ES', {
    day: 'numeric',
    month: 'numeric',
    timeZone: 'Europe/Madrid',
    year: 'numeric',
  })
    .format(date)
    .split('/')

  return `${day} ${MONTHS[Number(month) - 1]} ${year}`
}

const roles = (user: ManagementUser) =>
  user.isMember || user.isAdmin ? (
    <RoleLabels
      roles={[
        ...(user.isMember ? ['ROLE_MEMBER'] : []),
        ...(user.isAdmin ? ['ROLE_ADMIN'] : []),
      ]}
    />
  ) : (
    <Muted as="span" size="small">
      Sin rol
    </Muted>
  )

const person = (
  user: ManagementUser,
  details: string[],
  action?: ReactNode,
) => (
  <Who
    action={action}
    details={details}
    media={
      <Avatar email={user.email} image={user.image} name={user.name} size="s" />
    }
    title={user.name}
  />
)

/** In place of an id: the panel that registers someone. */
const NEW = 'new'

const defaults: ManagementUsersRequest = { page: 1, query: '', role: 'all' }

/** The address of this list with this request: only what is not the default. */
function addressOf(request: ManagementUsersRequest) {
  const params = new URLSearchParams()
  if (request.query) params.set('query', request.query)
  if (request.role !== defaults.role) params.set('role', request.role)
  if (request.page !== defaults.page) params.set('page', String(request.page))
  if (request.edit) params.set('edit', request.edit)
  const text = params.toString()

  return text ? `/admin/users?${text}` : '/admin/users'
}

interface ManagementUsersProperties {
  data: ManagementUsersResponse
  /** The user of `request.edit`. */
  editing?: ManagementUserDetails
  request: ManagementUsersRequest
}

export function ManagementUsers({
  data,
  editing,
  request,
}: ManagementUsersProperties) {
  const router = useRouter()
  const [text, setText] = useState(request.query)
  const [shownQuery, setShownQuery] = useState(request.query)
  const [, startTransition] = useTransition()
  const [members, setMember] = useOptimistic(
    {} as Record<string, boolean>,
    (current, change: { id: string; isMember: boolean }) => ({
      ...current,
      [change.id]: change.isMember,
    }),
  )

  if (request.query !== shownQuery) {
    setShownQuery(request.query)
    setText(request.query)
  }

  const go = (patch: Partial<ManagementUsersRequest>) =>
    router.push(addressOf({ ...request, edit: undefined, page: 1, ...patch }), {
      scroll: false,
    })

  const open = (edit?: string) =>
    router.push(addressOf({ ...request, edit }), { scroll: false })

  const edit = (user: ManagementUser) => (
    <Button
      aria-label={`Editar ${user.name}`}
      onPress={() => open(user.id)}
      size="sm"
      variant="alt"
    >
      Editar
    </Button>
  )

  const search = useDebouncedCallback(
    (query: string) =>
      query.trim() !== request.query && go({ query: query.trim() }),
    300,
  )

  const toggle = (user: ManagementUser, isMember: boolean) =>
    startTransition(async () => {
      setMember({ id: user.id, isMember })
      await enableUser(user.email, isMember)
      router.refresh()
    })

  const member = (user: ManagementUser, variant: 'bare' | 'compact') => (
    <Switch
      isSelected={members[user.id] ?? user.isMember}
      label="Socio"
      of={user.name}
      onChange={(isMember) => toggle(user, isMember)}
      variant={variant}
    />
  )

  const columns: Column<ManagementUser>[] = [
    {
      cell: (user) =>
        person(user, user.name === user.email ? [] : [user.email]),
      header: 'Usuario',
      id: 'user',
      isRowHeader: true,
      width: '34%',
    },
    { cell: roles, header: 'Roles', id: 'roles', width: '24%' },
    {
      cell: (user) => user.openLoans,
      header: 'Préstamos',
      id: 'loans',
      width: '11%',
    },
    {
      cell: (user) => (
        <span className="whitespace-nowrap">
          {registration(user.registeredAt)}
        </span>
      ),
      header: 'Alta',
      id: 'registered',
      width: '13%',
    },
    {
      cell: (user) => member(user, 'bare'),
      header: 'Socio',
      id: 'member',
      width: '8%',
    },
    {
      align: 'end',
      cell: edit,
      header: 'Acciones',
      id: 'actions',
      width: '10%',
    },
  ]

  const card = (user: ManagementUser) => (
    <>
      {person(
        user,
        [
          ...(user.name === user.email ? [] : [user.email]),
          pluralize(user.openLoans, 'préstamo abierto', 'préstamos abiertos'),
        ],
        edit(user),
      )}
      <div className="flex items-center justify-between gap-2">
        {roles(user)}
        {member(user, 'compact')}
      </div>
    </>
  )

  const filters: { count: number; id: ManagementUserRole; label: string }[] = [
    { count: data.counts.all, id: 'all', label: 'Todos' },
    { count: data.counts.members, id: 'members', label: 'Socios' },
    { count: data.counts.admins, id: 'admins', label: 'Administradores' },
    { count: data.counts.none, id: 'none', label: 'Sin rol' },
  ]

  return (
    <ManagementFrame
      actions={
        <LinkButton href={addressOf({ ...request, edit: NEW })}>
          <Icon name="plus" />
          Añadir usuario
        </LinkButton>
      }
      current="/admin/users"
      summary={`${pluralize(data.library.users, 'usuario', 'usuarios')}, ${pluralize(data.library.members, 'socio', 'socios')} y ${pluralize(data.library.admins, 'administrador', 'administradores')}`}
    >
      <PanelLayout
        panel={
          <UserPanel
            isNew={request.edit === NEW}
            key={editing?.id ?? request.edit}
            onClose={() => open(undefined)}
            user={editing}
          />
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SegmentedFilter
            label="Rol"
            onChange={(role) => go({ role })}
            options={filters}
            value={request.role}
          />
          <SearchField
            className="max-w-70 min-w-50 flex-1"
            label="Buscar usuarios"
            onChange={(value) => {
              setText(value)
              search(value)
            }}
            onSubmit={(value) => {
              search.cancel()
              if (value.trim() !== request.query) go({ query: value.trim() })
            }}
            placeholder="Nombre o correo"
            value={text}
          />
        </div>
        <DataTable
          card={card}
          columns={columns}
          empty="Ningún usuario coincide."
          label="Usuarios"
          minWidth={760}
          rows={data.users}
        />
        <Pagination
          onChange={(page) => go({ page })}
          page={data.page}
          pageSize={MANAGEMENT_USERS_PAGE_SIZE}
          total={data.total}
        />
      </PanelLayout>
    </ManagementFrame>
  )
}
