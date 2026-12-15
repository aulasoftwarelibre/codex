'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState, useTransition } from 'react'

import { createAppCode } from '@/app/(auth)/actions/app-code-actions'
import { Avatar } from '@/components/ui/avatar'
import { Button, LinkButton } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { NoticeBox } from '@/components/ui/notice-box'
import { Heading, Muted } from '@/components/ui/text'
import { isIos } from '@/lib/pwa/platform'

const spaced = (code: string) => code.replace(/^(\d{4})(\d{4})$/, '$1 $2')

/** After the emailed link, on an iPhone: Safari is signed in, the installed app is not. */
export function AppCodeOffer() {
  const router = useRouter()
  const [onIphone, setOnIphone] = useState<boolean>()
  const [answer, setAnswer] = useState<{ code?: string; error?: string }>({})
  const [isPending, startTransition] = useTransition()

  useEffect(() => {
    const iphone = isIos()
    setOnIphone(iphone)
    if (!iphone) router.replace('/')
  }, [router])

  if (!onIphone) return null

  const ask = () =>
    startTransition(async () => {
      setAnswer(await createAppCode())
    })

  return (
    <div className="flex flex-col items-center pt-6">
      <Card className="flex w-full max-w-110 flex-col items-start gap-4.5 p-8">
        <Avatar icon="check" />
        <Heading as="h1" size="h1-sm">
          Ya has entrado
        </Heading>
        <Muted>
          Si usas Codex instalada en la pantalla de inicio, la app no comparte
          la sesión con Safari. Pide un código y escríbelo en la app.
        </Muted>
        {answer.code ? (
          <>
            <Heading as="p" className="tabular-nums" size="h1">
              {spaced(answer.code)}
            </Heading>
            <NoticeBox>
              No lo compartas con nadie: da acceso a tu cuenta. Sirve una vez y
              caduca en 5 minutos.
            </NoticeBox>
          </>
        ) : (
          <Button fullWidth isPending={isPending} onPress={ask} variant="alt">
            Obtener un código para la app instalada
          </Button>
        )}
        {answer.error && <Muted role="alert">{answer.error}</Muted>}
        <LinkButton fullWidth href="/">
          Seguir en Safari
        </LinkButton>
      </Card>
    </div>
  )
}
