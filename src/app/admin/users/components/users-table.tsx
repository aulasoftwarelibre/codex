'use client'

import { type SortDescriptor, Table } from '@heroui/react'
import { useCallback, useState } from 'react'

import { UsersTableCell } from '@/app/admin/users/components/users-table-cell'
import type { UserResponse } from '@/core/user/dto/responses/user.response'

const COLUMNS = [
  { name: 'Email', uid: 'email' },
  { name: 'Roles', uid: 'roles' },
  { name: 'Acciones', uid: 'actions' },
]

interface UsersTableProperties {
  users: UserResponse[]
}

export function UsersTable(properties: UsersTableProperties) {
  const { sortDescriptor, sortHandle, users } = useController(properties)

  return (
    <Table>
      <Table.ScrollContainer>
        <Table.Content
          aria-label="Lista de usuarios"
          onSortChange={sortHandle}
          sortDescriptor={sortDescriptor}
        >
          <Table.Header columns={COLUMNS}>
            {(column) => (
              <Table.Column
                allowsSorting
                id={column.uid}
                isRowHeader={column.uid === 'email'}
                key={column.uid}
              >
                {column.name}
              </Table.Column>
            )}
          </Table.Header>
          <Table.Body items={users}>
            {(item) => (
              <Table.Row id={item.id}>
                {COLUMNS.map((column) => (
                  <Table.Cell key={column.uid}>
                    <UsersTableCell columnKey={column.uid} user={item} />
                  </Table.Cell>
                ))}
              </Table.Row>
            )}
          </Table.Body>
        </Table.Content>
      </Table.ScrollContainer>
    </Table>
  )
}

function useController(properties: UsersTableProperties) {
  const { users } = properties

  const [sortDescriptor, setSortDescriptor] = useState<SortDescriptor>({
    column: 'email',
    direction: 'ascending',
  })

  const sortHandle = useCallback(
    (nextSortDescriptor: SortDescriptor) => {
      setSortDescriptor(nextSortDescriptor)

      return {
        items: sortUsers(users, nextSortDescriptor),
      }
    },
    [users],
  )

  return { sortDescriptor, sortHandle, users: sortUsers(users, sortDescriptor) }
}

function sortUsers(users: UserResponse[], sortDescriptor: SortDescriptor) {
  const { column, direction } = sortDescriptor

  return users.sort((a, b) => {
    const first = a[column as keyof UserResponse]
    const second = b[column as keyof UserResponse]
    let cmp = first < second ? -1 : 1

    if (direction === 'descending') {
      cmp *= -1
    }

    return cmp
  })
}
