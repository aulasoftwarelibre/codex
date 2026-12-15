'use client'

import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/dialog'
import { notifyError, notifySuccess } from '@/components/ui/notices'
import { Muted } from '@/components/ui/text'
import { authClient } from '@/lib/auth/auth-client'

/** Ends every session but this one; passkeys are not touched. */
export function SignOutOthers() {
  const [isOpen, setOpen] = useState(false)

  async function confirm() {
    const { error } = await authClient.revokeOtherSessions()

    if (error) {
      notifyError('No se ha podido cerrar la sesión en los demás dispositivos.')
    } else {
      notifySuccess('Has cerrado la sesión en los demás dispositivos')
    }
    setOpen(false)
  }

  return (
    <>
      <Button onPress={() => setOpen(true)} variant="alt">
        Cerrar sesión en los demás dispositivos
      </Button>
      <ConfirmDialog
        action={confirm}
        confirmLabel="Cerrar sesiones"
        isOpen={isOpen}
        onClose={() => setOpen(false)}
        pendingLabel="Cerrando"
        title="¿Cerrar sesión en los demás dispositivos?"
        variant="primary"
      >
        <Muted>
          Se cierra tu sesión en todos los dispositivos menos en este. Tus
          llaves de acceso no se eliminan.
        </Muted>
      </ConfirmDialog>
    </>
  )
}
