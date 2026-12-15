'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ConfirmDialog } from '@/components/ui/dialog'
import { TextField } from '@/components/ui/fields'
import { NoticeBox } from '@/components/ui/notice-box'
import { notifyError, notifySuccess } from '@/components/ui/notices'
import { Row, Rows } from '@/components/ui/rows'
import { Heading, Muted } from '@/components/ui/text'
import { authClient } from '@/lib/auth/auth-client'
import { addPasskey, usePasskeySupport } from '@/lib/auth/passkeys'

const added = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'long',
  timeZone: 'Europe/Madrid',
  year: 'numeric',
})

export interface PasskeyItem {
  createdAt: Date
  id: string
  lastUsedAt: Date | null
  name: string
}

interface MyPasskeysProperties {
  passkeys: readonly PasskeyItem[]
}

const detail = ({ createdAt, lastUsedAt }: PasskeyItem) =>
  `Añadida el ${added.format(createdAt)} · ${
    lastUsedAt ? `Último uso el ${added.format(lastUsedAt)}` : 'Nunca usada'
  }`

function PasskeyActions({ passkey }: { passkey: PasskeyItem }) {
  const router = useRouter()
  const [dialog, setDialog] = useState<'remove' | 'rename'>()
  const close = () => setDialog(undefined)

  async function rename(data: FormData) {
    const { error } = await authClient.passkey.updatePasskey({
      id: passkey.id,
      name: String(data.get('name') ?? '').trim(),
    })
    if (error) return notifyError('No se ha podido cambiar el nombre.')

    close()
    notifySuccess('Nombre cambiado')
    router.refresh()
  }

  async function remove() {
    const { error } = await authClient.passkey.deletePasskey({
      id: passkey.id,
    })
    if (error) return notifyError('No se ha podido eliminar la llave.')

    close()
    notifySuccess('Llave de acceso eliminada')
    router.refresh()
  }

  return (
    <>
      <Button
        aria-label={`Renombrar ${passkey.name}`}
        onPress={() => setDialog('rename')}
        size="sm"
        variant="alt"
      >
        Renombrar
      </Button>
      <Button
        aria-label={`Eliminar ${passkey.name}`}
        onPress={() => setDialog('remove')}
        size="sm"
        variant="bad"
      >
        Eliminar
      </Button>
      <ConfirmDialog
        action={rename}
        confirmLabel="Guardar"
        isOpen={dialog === 'rename'}
        onClose={close}
        pendingLabel="Guardando"
        title="Renombrar llave de acceso"
        variant="primary"
      >
        <TextField
          defaultValue={passkey.name}
          isRequired
          label="Nombre"
          name="name"
        />
      </ConfirmDialog>
      <ConfirmDialog
        action={remove}
        confirmLabel="Eliminar"
        isOpen={dialog === 'remove'}
        onClose={close}
        pendingLabel="Eliminando"
        title="¿Eliminar esta llave de acceso?"
      >
        <Muted>
          «{passkey.name}» ya no podrá usarse para entrar. Si la cuenta sigue
          abierta en ese dispositivo, la sesión no se cierra.
        </Muted>
      </ConfirmDialog>
    </>
  )
}

/** The devices that sign in as the person without the email link. */
export function MyPasskeys({ passkeys }: MyPasskeysProperties) {
  const router = useRouter()
  const [failure, setFailure] = useState<string>()
  const [isPending, startTransition] = useTransition()

  if (!usePasskeySupport()) return null

  const onAdd = () =>
    startTransition(async () => {
      setFailure(undefined)
      const error = await addPasskey()
      if (error) return setFailure(error)

      notifySuccess('Llave de acceso añadida')
      router.refresh()
    })

  return (
    <Card as="section" aria-label="Llaves de acceso" className="p-6">
      <Heading as="h2">Llaves de acceso</Heading>
      <Muted className="mt-2 mb-3">
        Con una llave de acceso entras desde este dispositivo sin esperar al
        correo.
      </Muted>
      <Muted className="mb-3" size="hint">
        Eliminar una llave no cierra ninguna sesión. Para cerrarlas, usa «Cerrar
        sesión en los demás dispositivos», en Mi perfil.
      </Muted>
      {passkeys.length === 0 ? (
        <Muted>Aún no tienes ninguna llave de acceso.</Muted>
      ) : (
        <Rows label="Tus llaves de acceso">
          {passkeys.map((passkey) => (
            <Row
              actions={<PasskeyActions passkey={passkey} />}
              detail={detail(passkey)}
              key={passkey.id}
              title={passkey.name}
            />
          ))}
        </Rows>
      )}
      <div className="mt-4 flex flex-col items-start gap-3">
        {failure && <NoticeBox>{failure}</NoticeBox>}
        <Button isPending={isPending} onPress={onAdd} variant="alt">
          Añadir llave
        </Button>
      </div>
    </Card>
  )
}
