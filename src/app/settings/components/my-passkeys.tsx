'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { NoticeBox } from '@/components/ui/notice-box'
import { notifySuccess } from '@/components/ui/notices'
import { Row, Rows } from '@/components/ui/rows'
import { Heading, Muted } from '@/components/ui/text'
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
  name: string
}

interface MyPasskeysProperties {
  passkeys: readonly PasskeyItem[]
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
      {passkeys.length === 0 ? (
        <Muted>Aún no tienes ninguna llave de acceso.</Muted>
      ) : (
        <Rows label="Tus llaves de acceso">
          {passkeys.map((passkey) => (
            <Row
              detail={`Añadida el ${added.format(passkey.createdAt)}`}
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
