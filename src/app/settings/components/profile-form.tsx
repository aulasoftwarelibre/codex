'use client'

import { useActionState, useEffect, useState, useTransition } from 'react'

import { DeleteUserDialog } from '@/app/components/delete-user-dialog'
import { SignOutOthers } from '@/app/settings/components/sign-out-others'

import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { TextField } from '@/components/ui/fields'
import { Form, SubmitButton } from '@/components/ui/form'
import { notifyError, notifySuccess } from '@/components/ui/notices'
import { RoleLabels } from '@/components/ui/role-labels'
import { SegmentedRadioGroup } from '@/components/ui/segmented'
import { Heading, Muted } from '@/components/ui/text'
import type { UserResponse } from '@/core/user/dto/responses/user.response'
import type { DeleteUserForm } from '@/core/user/infrastructure/actions/delete-user'
import { updateSetting } from '@/core/user/infrastructure/actions/update-setting'
import { useTheme } from '@/lib/hooks/use-theme'
import { FormResponse } from '@/lib/zod/form-response'

const THEMES = [
  { id: 'system', label: 'Sistema' },
  { id: 'light', label: 'Claro' },
  { id: 'dark', label: 'Oscuro' },
] as const

type ThemeChoice = (typeof THEMES)[number]['id']

interface ProfileFormProperties {
  /** Deletes the signed-in person's own account. */
  deleteAccount: (
    previousState: FormResponse<DeleteUserForm>,
    formData: FormData,
  ) => Promise<FormResponse<DeleteUserForm>>
  openLoans: number
  /** It leaves the page unless it fails. */
  signOut: () => Promise<void>
  user: UserResponse
}

export function ProfileForm({
  deleteAccount,
  openLoans,
  signOut,
  user,
}: ProfileFormProperties) {
  const { email, image, name, roles } = user
  const { setTheme, theme } = useTheme()
  const [, startTransition] = useTransition()
  const [isDeleting, setDeleting] = useState(false)
  const [state, action] = useActionState(
    updateSetting,
    FormResponse.initialState({ field: 'name' as const, value: name }),
  )

  useEffect(() => {
    if (state.success) notifySuccess('Perfil actualizado')
  }, [state])

  const onSignOut = () =>
    startTransition(async () => {
      await signOut()
      notifyError('No se ha podido cerrar la sesión.')
    })

  return (
    <Card as="section" className="p-6" aria-label="Ajustes">
      <Form action={action} className="flex flex-col gap-5">
        <Heading as="h2">Ajustes de usuario</Heading>
        <div className="flex items-center gap-4">
          <Avatar email={email} image={image} name={name} size="l" />
          <div>
            <b>Imagen de perfil</b>
            <Muted size="hint">
              Se toma de Gravatar con tu dirección de correo.
            </Muted>
            <RoleLabels className="mt-2" roles={roles} />
          </div>
        </div>
        <input name="field" type="hidden" value="name" />
        <TextField
          defaultValue={state.data.value}
          hint="Introduce tu nombre completo o con el que más se te conoce."
          isRequired
          label="Nombre visible"
          maxLength={64}
          name="value"
          state={state}
        />
        <TextField
          defaultValue={email}
          hint="Es la dirección de acceso a la plataforma. No se puede cambiar."
          isReadOnly
          label="Dirección de correo electrónico"
        />
        <SegmentedRadioGroup<ThemeChoice>
          label="Tema"
          onChange={setTheme}
          options={THEMES}
          value={(theme as ThemeChoice | undefined) ?? 'system'}
        />
        <div className="flex justify-end">
          <SubmitButton>Guardar cambios</SubmitButton>
        </div>
        <div className="flex flex-col items-start gap-3 border-t border-line pt-5">
          <Button onPress={onSignOut} variant="alt">
            Cerrar sesión
          </Button>
          <SignOutOthers />
          <Muted size="hint">
            Eliminar una llave de acceso no cierra sesiones: para eso, usa este
            botón.
          </Muted>
          <Muted size="hint">
            Para eliminar tu cuenta tienes que haber devuelto todos tus libros.
          </Muted>
          <Button onPress={() => setDeleting(true)} size="sm" variant="bad">
            Eliminar mi cuenta
          </Button>
        </div>
      </Form>
      <DeleteUserDialog
        action={deleteAccount}
        isOpen={isDeleting}
        onClose={() => setDeleting(false)}
        onDeleted={onSignOut}
        own
        user={{ email, id: user.id, name, openLoans }}
      />
    </Card>
  )
}
