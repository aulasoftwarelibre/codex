'use client'

import { useRouter } from 'next/navigation'
import { useOptimistic, useState, useTransition } from 'react'
import { useDebouncedCallback } from 'use-debounce'

import { ManagementFrame } from '@/app/admin/components/management-frame'
import { Avatar } from '@/components/ui/avatar'
import { type Column, DataTable } from '@/components/ui/data-table'
import { Pagination } from '@/components/ui/pagination'
import { RoleLabels } from '@/components/ui/role-labels'
import { SearchField } from '@/components/ui/search-field'
import { SegmentedFilter } from '@/components/ui/segmented'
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

const person = (user: ManagementUser, details: string[]) => (
  <Who
    details={details}
    media={
      <Avatar email={user.email} image={user.image} name={user.name} size="s" />
    }
    title={user.name}
  />
)

const defaults: ManagementUsersRequest = { page: 1, query: '', role: 'all' }

/** The address of this list with this request: only what is not the default. */
function addressOf(request: ManagementUsersRequest) {
  const params = new URLSearchParams()
  if (request.query) params.set('query', request.query)
  if (request.role !== defaults.role) params.set('role', request.role)
  if (request.page !== defaults.page) params.set('page', String(request.page))
  const text = params.toString()

  return text ? `/admin/users?${text}` : '/admin/users'
}

interface ManagementUsersProperties {
  data: ManagementUsersResponse
  request: ManagementUsersRequest
}

export function ManagementUsers({ data, request }: ManagementUsersProperties) {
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
    router.push(addressOf({ ...request, page: 1, ...patch }), {
      scroll: false,
    })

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
  ]

  const card = (user: ManagementUser) => (
    <>
      {person(user, [
        ...(user.name === user.email ? [] : [user.email]),
        pluralize(user.openLoans, 'préstamo abierto', 'préstamos abiertos'),
      ])}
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
      current="/admin/users"
      summary={`${pluralize(data.library.users, 'usuario', 'usuarios')}, ${pluralize(data.library.members, 'socio', 'socios')} y ${pluralize(data.library.admins, 'administrador', 'administradores')}`}
    >
      <div className="flex min-w-0 flex-col gap-4">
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
      </div>
    </ManagementFrame>
  )
}
