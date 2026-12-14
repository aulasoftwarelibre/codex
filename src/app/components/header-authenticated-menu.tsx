import {
  AdjustmentsHorizontalIcon,
  ArrowLeftEndOnRectangleIcon,
  PlusIcon,
  QrCodeIcon,
  UserIcon,
} from '@heroicons/react/24/outline'
import { Avatar, Dropdown, Label } from '@heroui/react'
import { User } from '@/app/components/user'

import type { UserResponse } from '@/core/user/dto/responses/user.response'

interface HeaderAuthenticatedMenuProperties {
  user: UserResponse
}

const OPTIONS = [
  { key: 'profile', roles: ['ROLE_USER'], url: '/settings/profile' },
  { key: 'scan', roles: ['ROLE_USER'], url: '/scan' },
  { key: 'add_book', roles: ['ROLE_ADMIN'], url: '/books/new' },
  { key: 'admin', roles: ['ROLE_ADMIN'], url: '/admin/users' },
  { key: 'signout', roles: ['ROLE_USER'], url: '/signout' },
]

export function HeaderAuthenticatedMenu(
  properties: HeaderAuthenticatedMenuProperties,
) {
  const {
    user: { email, image, name, roles },
  } = properties

  const disabledKeys = OPTIONS.filter(
    (option) => !option.roles.some((role) => roles.includes(role)),
  ).map((option) => option.key)

  return (
    <Dropdown>
      <Dropdown.Trigger aria-label="Menú de usuario">
        <Avatar size="md">
          {image && <Avatar.Image src={image} />}
          <Avatar.Fallback>
            <UserIcon height={24} width={24} />
          </Avatar.Fallback>
        </Avatar>
      </Dropdown.Trigger>
      <Dropdown.Popover placement="bottom end">
        <Dropdown.Menu aria-label="Profile actions" disabledKeys={disabledKeys}>
          <Dropdown.Item
            href="/settings/profile"
            id="profile"
            textValue="Perfil"
          >
            <User
              avatarSrc={image || undefined}
              description={email}
              name={name || 'Bienvenido'}
            />
          </Dropdown.Item>
          <Dropdown.Item href="/scan" id="scan" textValue="Escanear">
            <QrCodeIcon height={24} width={24} />
            <Label>Escanear</Label>
          </Dropdown.Item>
          <Dropdown.Item
            href="/books/new"
            id="add_book"
            textValue="Añadir libro"
          >
            <PlusIcon height={24} width={24} />
            <Label>Añadir libro</Label>
          </Dropdown.Item>
          <Dropdown.Item href="/admin/users" id="admin" textValue="Administrar">
            <AdjustmentsHorizontalIcon height={24} width={24} />
            <Label>Administrar</Label>
          </Dropdown.Item>
          <Dropdown.Item href="/signout" id="signout" textValue="Cerrar sesión">
            <ArrowLeftEndOnRectangleIcon height={24} width={24} />
            <Label>Cerrar sesión</Label>
          </Dropdown.Item>
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  )
}
