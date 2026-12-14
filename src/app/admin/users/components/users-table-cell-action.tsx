'use client'

import { Label, Switch } from '@heroui/react'

import type { UserResponse } from '@/core/user/dto/responses/user.response'
import { enableUser } from '@/core/user/infrastructure/actions/enable-user'

interface UsersTableCellActionProperties {
  user: UserResponse
}

export function UsersTableCellAction(
  properties: UsersTableCellActionProperties,
) {
  const { user } = properties
  const enabled = user.roles.includes('ROLE_MEMBER')

  const selectHandler = async (isSelected: boolean) => {
    await enableUser(user.email, isSelected)
  }

  return (
    <Switch defaultSelected={enabled} onChange={selectHandler}>
      <Switch.Content>
        <Switch.Control>
          <Switch.Thumb />
        </Switch.Control>
        <Label>Socio</Label>
      </Switch.Content>
    </Switch>
  )
}
