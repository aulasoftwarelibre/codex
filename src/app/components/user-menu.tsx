'use client'

import { useTransition } from 'react'

import { managementLinks, sections } from '@/app/components/sections'
import { Avatar, AvatarButton } from '@/components/ui/avatar'
import {
  Menu,
  MenuDivider,
  MenuItem,
  MenuSection,
  MenuSwitch,
} from '@/components/ui/menu'
import { notifyError } from '@/components/ui/notices'
import { RoleLabels } from '@/components/ui/role-labels'
import { Muted } from '@/components/ui/text'
import type { UserResponse } from '@/core/user/dto/responses/user.response'
import { useTheme } from '@/lib/hooks/use-theme'

interface UserMenuProperties {
  /** Books the person has on loan. */
  loans?: number
  /** It leaves the page unless it fails. */
  signOut: () => Promise<void>
  user: UserResponse
}

export function UserMenu({ loans, signOut, user }: UserMenuProperties) {
  const { email, image, name, roles } = user
  const { isDark, setTheme } = useTheme()
  const [, startTransition] = useTransition()

  const onSignOut = () =>
    startTransition(async () => {
      await signOut()
      notifyError('No se ha podido cerrar la sesión.')
    })

  return (
    <Menu
      header={
        <>
          <Avatar email={email} image={image} name={name} />
          <div className="min-w-0">
            <b className="block truncate">{name || email}</b>
            {name && (
              <Muted className="truncate" size="hint">
                {email}
              </Muted>
            )}
            <RoleLabels className="mt-1.5" roles={roles} />
          </div>
        </>
      }
      label="Menú de usuario"
      trigger={
        <AvatarButton
          email={email}
          image={image}
          label="Menú de usuario"
          name={name}
        />
      }
    >
      <MenuItem href="/settings/profile" icon="user">
        Mi perfil
      </MenuItem>
      <MenuItem
        count={loans || undefined}
        href={sections.myLoans.href}
        icon="my-loans"
      >
        Mis préstamos
      </MenuItem>
      <MenuItem href="/scan" icon="scan">
        Escanear
      </MenuItem>
      <MenuDivider />
      {roles.includes('ROLE_ADMIN') && (
        <>
          <MenuSection label="Administración">
            <MenuItem href={managementLinks.books} icon="books">
              Libros
            </MenuItem>
            <MenuItem href={managementLinks.users} icon="users">
              Usuarios
            </MenuItem>
            <MenuItem href={managementLinks.loans} icon="loans">
              Préstamos
            </MenuItem>
          </MenuSection>
          <MenuDivider />
        </>
      )}
      <MenuSwitch
        icon="moon"
        isSelected={isDark}
        onChange={(dark) => setTheme(dark ? 'dark' : 'light')}
      >
        Tema oscuro
      </MenuSwitch>
      <MenuItem icon="sign-out" onAction={onSignOut} variant="danger">
        Cerrar sesión
      </MenuItem>
    </Menu>
  )
}
