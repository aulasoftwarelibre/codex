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
import {
  type RegisterUserForm,
  registerUser,
} from '@/core/user/infrastructure/actions/register-user'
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
  /** Registering someone new, instead of editing `user`. */
  isNew?: boolean
  onClose: () => void
  /** Closed without one, unless it is new. */
  user?: ManagementUserDetails
}

export function UserPanel({ isNew, onClose, user }: UserPanelProperties) {
  if (isNew)
    return (
      <SidePanel isOpen onClose={onClose} title="Añadir usuario">
        <NewUserForm onClose={onClose} />
      </SidePanel>
    )

  return <EditUserPanel onClose={onClose} user={user} />
}

function EditUserPanel({ onClose, user }: Omit<UserPanelProperties, 'isNew'>) {
  // Above the keyed form, so a save that changes a role still closes it
  const initialState = FormResponse.initialState<EditUserForm>({
    email: user?.email ?? '',
    id: user?.id ?? '',
    isAdmin: user?.isAdmin ?? false,
    isMember: user?.isMember ?? false,
    name: user?.name ?? '',
  })
  const [state, action] = useActionState(editUser, initialState)
  const rolesKey = user && `${user.isMember}-${user.isAdmin}`
  // A result from before the form remounted belongs to the old form
  const [shownKey, setShownKey] = useState(rolesKey)
  const [stale, setStale] = useState<typeof state>()
  if (rolesKey !== shownKey) {
    setShownKey(rolesKey)
    setStale(state)
  }

  const saved = useEffectEvent(() => {
    notifySuccess('Usuario actualizado')
    onClose()
  })

  useEffect(() => {
    if (state.success) saved()
  }, [state])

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
      {user && (
        // Remounts when the list changes a role, so the switches follow it
        <UserForm
          action={action}
          key={rolesKey}
          onClose={onClose}
          state={state === stale ? initialState : state}
          user={user}
        />
      )}
    </SidePanel>
  )
}

interface UserFormProperties {
  action: (payload: FormData) => void
  onClose: () => void
  state: FormResponse<EditUserForm>
  user: ManagementUserDetails
}

function UserForm({ action, onClose, state, user }: UserFormProperties) {
  const unnamed = user.name === user.email
  const [isDeleting, setDeleting] = useState(false)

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

function NewUserForm({ onClose }: { onClose: () => void }) {
  const [state, action] = useActionState(
    registerUser,
    FormResponse.initialState<RegisterUserForm>({
      email: '',
      isAdmin: false,
      isMember: false,
      name: '',
    }),
  )

  const saved = useEffectEvent(() => {
    notifySuccess('Usuario registrado')
    onClose()
  })

  useEffect(() => {
    if (state.success) saved()
  }, [state])

  return (
    <Form action={action} aria-label="Añadir usuario">
      <TextField label="Nombre" maxLength={64} name="name" state={state} />
      <TextField
        isRequired
        label="Correo"
        name="email"
        state={state}
        type="email"
      />
      <Switch
        hint="Puede pedir libros prestados"
        label="Socio"
        name="isMember"
        state={state}
      />
      <Switch
        hint="Gestiona catálogo, usuarios y préstamos"
        label="Administrador"
        name="isAdmin"
        state={state}
      />
      <NoticeBox>
        No se envía ningún mensaje: la persona entra con el enlace de siempre y
        encuentra sus roles.
      </NoticeBox>
      <PanelActions>
        <Button onPress={onClose} size="sm" variant="alt">
          Cancelar
        </Button>
        <SubmitButton size="sm">Guardar</SubmitButton>
      </PanelActions>
    </Form>
  )
}
