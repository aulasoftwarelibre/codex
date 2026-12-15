'use client'

import { useState } from 'react'

import { ConfirmDialog } from '@/components/ui/dialog'
import { TextField } from '@/components/ui/fields'
import { NoticeBox } from '@/components/ui/notice-box'
import type { DeleteUserForm } from '@/core/user/infrastructure/actions/delete-user'
import { pluralize } from '@/lib/utils/pluralize'
import { FormResponse, fieldError } from '@/lib/zod/form-response'

interface DeleteUserDialogProperties {
  /** The server checks the email, the loans and who asks. */
  action: (
    previousState: FormResponse<DeleteUserForm>,
    formData: FormData,
  ) => Promise<FormResponse<DeleteUserForm>>
  isOpen: boolean
  onClose: () => void
  onDeleted: () => void
  /** The person deleting their own account, not an admin deleting another's. */
  own?: boolean
  user: { email: string; id: string; name: string; openLoans: number }
}

/** Deleting needs the user's email typed, and no books on loan. */
export function DeleteUserDialog({
  action,
  isOpen,
  onClose,
  onDeleted,
  own = false,
  user,
}: DeleteUserDialogProperties) {
  const initial = FormResponse.initialState<DeleteUserForm>({
    email: '',
    id: user.id,
  })
  const [typed, setTyped] = useState('')
  const [state, setState] = useState(initial)

  const close = () => {
    setTyped('')
    setState(initial)
    onClose()
  }

  async function confirm(data: FormData) {
    data.set('id', user.id)
    const result = await action(state, data)
    setState(result)
    if (result.success) onDeleted()
  }

  const blocked = user.openLoans > 0
  const matches = typed.trim().toLowerCase() === user.email.toLowerCase()
  const refusal = fieldError(state, 'id')

  return (
    <ConfirmDialog
      action={confirm}
      confirmLabel={own ? 'Eliminar cuenta' : 'Eliminar usuario'}
      isConfirmDisabled={blocked || !matches}
      isOpen={isOpen}
      onClose={close}
      pendingLabel="Eliminando"
      title={own ? '¿Eliminar tu cuenta?' : `¿Eliminar a ${user.name}?`}
    >
      <p>
        {own
          ? 'Se borra tu cuenta y tus reseñas. Tu histórico de préstamos se conserva sin tu nombre. Si vuelves a entrar con este correo, se crea una cuenta nueva, sin roles ni historial.'
          : 'Se borra su cuenta y no podrá iniciar sesión. Sus reseñas se eliminan y su histórico de préstamos se conserva sin nombre.'}
      </p>
      {blocked ? (
        <NoticeBox>
          {own
            ? `Tienes ${pluralize(user.openLoans, 'préstamo abierto', 'préstamos abiertos')}. Para eliminar tu cuenta, antes tienes que devolver los libros.`
            : `Tiene ${pluralize(user.openLoans, 'préstamo abierto', 'préstamos abiertos')}. Para eliminarlo, antes hay que registrar su devolución.`}
        </NoticeBox>
      ) : (
        <>
          <p>
            {own
              ? 'No se puede deshacer.'
              : 'No se puede deshacer. Si solo quieres que deje de pedir libros, quítale el rol de socio.'}
          </p>
          <TextField
            autoComplete="off"
            label={
              own
                ? 'Escribe tu correo para confirmar'
                : 'Escribe su correo para confirmar'
            }
            name="email"
            onChange={setTyped}
            placeholder={user.email}
            state={state}
            value={typed}
          />
        </>
      )}
      {refusal && <NoticeBox>{refusal}</NoticeBox>}
    </ConfirmDialog>
  )
}
