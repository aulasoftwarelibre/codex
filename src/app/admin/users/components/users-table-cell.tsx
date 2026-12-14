'use client'

import type { Key } from 'react'
import { UsersTableCellAction } from '@/app/admin/users/components/users-table-cell-action'
import { User } from '@/app/components/user'
import type { UserResponse } from '@/core/user/dto/responses/user.response'
import { gravatar } from '@/lib/utils/gravatar'

interface UsersTableCellProperties {
  columnKey: Key
  user: UserResponse
}

export function UsersTableCell(properties: UsersTableCellProperties) {
  const { columnKey, user } = properties

  switch (columnKey) {
    case 'email': {
      return (
        <User
          avatarSrc={gravatar(user.email)}
          description={user.email}
          name={user.name}
        />
      )
    }
    case 'roles': {
      return (
        <div className="flex flex-col">
          <p className="text-bold pl-1 text-sm capitalize">
            {user.roles.join(', ')}
          </p>
        </div>
      )
    }
    case 'actions': {
      return <UsersTableCellAction user={user} />
    }
    default: {
      return user[columnKey as keyof UserResponse]
    }
  }
}
