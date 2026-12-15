'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

import { ConfirmDialog } from '@/components/ui/dialog'
import { notifyError, notifySuccess } from '@/components/ui/notices'
import { Muted } from '@/components/ui/text'
import {
  dismissInvitation,
  wasDismissedRecently,
} from '@/lib/auth/passkey-invitation'
import { addPasskey, supportsPasskeys } from '@/lib/auth/passkeys'

interface PasskeyInvitationProperties {
  /** False for the accounts that may have no passkeys. */
  eligible: boolean
  /** Where to go once answered or when there is nothing to ask. */
  then?: string
}

/** Right after an email sign-in: offers a passkey for this device. */
export function PasskeyInvitation({
  eligible,
  then,
}: PasskeyInvitationProperties) {
  const router = useRouter()
  const [isOpen, setOpen] = useState(false)

  useEffect(() => {
    if (eligible && supportsPasskeys() && !wasDismissedRecently()) {
      setOpen(true)
    } else if (then) {
      router.replace(then)
    }
  }, [eligible, router, then])

  const finish = () => {
    setOpen(false)
    if (then) router.replace(then)
  }

  async function create() {
    const error = await addPasskey()
    if (error) return notifyError(error)

    notifySuccess('Llave de acceso añadida')
    finish()
  }

  return (
    <ConfirmDialog
      action={create}
      cancelLabel="Ahora no"
      confirmLabel="Crear llave"
      isOpen={isOpen}
      onClose={() => {
        dismissInvitation()
        finish()
      }}
      pendingLabel="Creando"
      title="¿Entrar sin esperar al correo?"
      variant="primary"
    >
      <Muted>
        Crea una llave de acceso en este dispositivo y la próxima vez entrarás
        sin el enlace por correo.
      </Muted>
    </ConfirmDialog>
  )
}
