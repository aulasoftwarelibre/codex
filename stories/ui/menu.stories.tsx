import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { useState } from 'react'

import { Avatar, AvatarButton } from '@/components/ui/avatar'
import {
  Menu,
  MenuDivider,
  MenuItem,
  MenuSection,
  MenuSwitch,
} from '@/components/ui/menu'
import { StatusLabel } from '@/components/ui/status-label'
import { Muted } from '@/components/ui/text'

const meta = { title: 'UI/Menu' } satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

function Example() {
  const [isDark, setDark] = useState(false)

  return (
    <div className="flex justify-end bg-bg p-4">
      <Menu
        header={
          <>
            <Avatar name="Marta Cabello" />
            <div className="min-w-0">
              <b>Marta Cabello</b>
              <Muted className="truncate" size="hint">
                marta.cabello@example.org
              </Muted>
              <div className="mt-1.5 flex gap-1">
                <StatusLabel dot={false}>Socio</StatusLabel>
                <StatusLabel dot={false} tone="ok">
                  Administrador
                </StatusLabel>
              </div>
            </div>
          </>
        }
        label="Menú de usuario"
        trigger={<AvatarButton label="Menú de usuario" name="Marta Cabello" />}
      >
        <MenuItem href="#" icon="user">
          Mi perfil
        </MenuItem>
        <MenuItem count={2} href="#" icon="my-loans">
          Mis préstamos
        </MenuItem>
        <MenuItem href="#" icon="scan">
          Escanear
        </MenuItem>
        <MenuDivider />
        <MenuSection label="Administración">
          <MenuItem href="#" icon="books">
            Libros
          </MenuItem>
          <MenuItem href="#" icon="users">
            Usuarios
          </MenuItem>
          <MenuItem href="#" icon="loans">
            Préstamos
          </MenuItem>
        </MenuSection>
        <MenuDivider />
        <MenuSwitch icon="moon" isSelected={isDark} onChange={setDark}>
          Tema oscuro
        </MenuSwitch>
        <MenuItem icon="sign-out" onAction={() => {}} variant="danger">
          Cerrar sesión
        </MenuItem>
      </Menu>
    </div>
  )
}

/** It opens outside the story: change the theme in the toolbar. */
export const User: Story = { render: () => <Example /> }

export const Visitor: Story = {
  render: () => (
    <div className="flex justify-end bg-bg p-4">
      <Menu
        label="Menú de visitante"
        trigger={<AvatarButton label="Menú de visitante" name="Visitante" />}
      >
        <MenuItem href="#" variant="primary">
          Iniciar sesión
        </MenuItem>
        <MenuItem href="#">Catálogo</MenuItem>
      </Menu>
    </div>
  ),
}
