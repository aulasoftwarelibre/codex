'use client'

import { useActionState, useEffect, useEffectEvent, useState } from 'react'

import { DeleteUserDialog } from '@/app/components/delete-user-dialog'

import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { TextField } from '@/components/ui/fields'
import { Form, SubmitButton } from '@/components/ui/form'
import { NoticeBox } from '@/components/ui/notice-box'
import { notifySuccess } from '@/components/ui/notices'
import { PanelActions, SidePanel } from '@/components/ui/side-panel'
import { Switch } from '@/components/ui/switch'
import type { ManagementUserDetails } from '@/core/user/dto/responses/management-users.response'
import { deleteUser } from '@/core/user/infrastructure/actions/delete-user'
import {
  type EditUserForm,
  editUser,
} from '@/core/user/infrastructure/actions/edit-user'
import { FormResponse } from '@/lib/zod/form-response'

const registered = (date: Date) =>
  `Alta el ${new Intl.DateTimeFormat('es-ES', {
    dateStyle: 'long',
    timeZone: 'Europe/Madrid',
  }).format(date)}`

const loansWarning = (loans: number) =>
  loans === 1
    ? 'Tiene 1 préstamo abierto. Si deja de ser socio, sigue siendo el prestatario hasta que devuelva el libro.'
    : `Tiene ${loans} préstamos abiertos. Si deja de ser socio, sigue siendo el prestatario hasta que devuelva los libros.`

interface UserPanelProperties {
  onClose: () => void
  /** Closed without one. */
  user?: ManagementUserDetails
}

export function UserPanel({ onClose, user }: UserPanelProperties) {
  return (
    <SidePanel
      hint={user && registered(user.registeredAt)}
      isOpen={!!user}
      media={
        user && (
          <Avatar email={user.email} image={user.image} name={user.name} />
        )
      }
      onClose={onClose}
      title={user?.name ?? ''}
    >
      {user && <UserForm onClose={onClose} user={user} />}
    </SidePanel>
  )
}

interface UserFormProperties {
  onClose: () => void
  user: ManagementUserDetails
}

function UserForm({ onClose, user }: UserFormProperties) {
  const [state, action] = useActionState(
    editUser,
    FormResponse.initialState<EditUserForm>({
      email: user.email,
      id: user.id,
      isAdmin: user.isAdmin,
      isMember: user.isMember,
      name: user.name,
    }),
  )
  const unnamed = user.name === user.email
  const [isDeleting, setDeleting] = useState(false)

  const saved = useEffectEvent(() => {
    notifySuccess('Usuario actualizado')
    onClose()
  })

  useEffect(() => {
    if (state.success) saved()
  }, [state])

  const deleted = () => {
    notifySuccess('Usuario eliminado')
    onClose()
  }

  const keepsAdmin = user.isAdmin && user.keepsAdminRole

  return (
    <Form action={action} aria-label="Editar usuario">
      <input name="id" type="hidden" value={user.id} />
      <TextField
        defaultValue={unnamed ? '' : user.name}
        label="Nombre"
        maxLength={64}
        name="name"
        state={state}
      />
      <TextField
        defaultValue={user.email}
        isRequired
        label="Correo"
        name="email"
        state={state}
        type="email"
      />
      <Switch
        defaultSelected={user.isMember}
        hint="Puede pedir libros prestados"
        label="Socio"
        name="isMember"
        state={state}
      />
      <Switch
        defaultSelected={user.isAdmin}
        hint={
          keepsAdmin
            ? 'Su correo está en ADMIN_EMAILS: recupera el rol cada vez que inicia sesión.'
            : 'Gestiona catálogo, usuarios y préstamos'
        }
        isDisabled={keepsAdmin}
        label="Administrador"
        name="isAdmin"
        state={state}
      />
      {/* A disabled switch is not sent */}
      {keepsAdmin && <input name="isAdmin" type="hidden" value="on" />}
      {user.openLoans > 0 && (
        <NoticeBox>{loansWarning(user.openLoans)}</NoticeBox>
      )}
      <PanelActions>
        <Button onPress={() => setDeleting(true)} size="sm" variant="bad">
          Eliminar
        </Button>
        <Button onPress={onClose} size="sm" variant="alt">
          Cancelar
        </Button>
        <SubmitButton size="sm">Guardar</SubmitButton>
      </PanelActions>
      <DeleteUserDialog
        action={deleteUser}
        isOpen={isDeleting}
        onClose={() => setDeleting(false)}
        onDeleted={deleted}
        user={user}
      />
    </Form>
  )
}
