'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useActionState, useEffect, useState, useTransition } from 'react'

import {
  type AppCodeForm,
  signInWithCode,
} from '@/app/(auth)/actions/app-code-actions'
import { signInAction } from '@/app/(auth)/actions/sign-in-action'
import { Avatar } from '@/components/ui/avatar'
import { Button, LinkButton } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { TextField } from '@/components/ui/fields'
import { Form, SubmitButton } from '@/components/ui/form'
import { NoticeBox } from '@/components/ui/notice-box'
import { Heading, Muted } from '@/components/ui/text'
import {
  signInWithPasskey,
  signInWithPasskeyAutofill,
  usePasskeyAutofill,
  usePasskeySupport,
} from '@/lib/auth/passkeys'
import { isInstalled, isIos } from '@/lib/pwa/platform'
import { FormResponse } from '@/lib/zod/form-response'

/** The installed app on an iPhone does not share the session with Safari. */
function CodeForm() {
  const [state, action] = useActionState(
    signInWithCode,
    FormResponse.initialState<AppCodeForm>({ code: '' }),
  )

  return (
    <Form
      action={action}
      aria-label="Entrar con un código"
      className="flex w-full flex-col gap-3"
    >
      <Muted>
        En el iPhone, el enlace se abre en Safari. Después, pide allí el código
        para la app instalada y escríbelo aquí.
      </Muted>
      <TextField
        autoComplete="one-time-code"
        inputMode="numeric"
        label="Código para la app instalada"
        name="code"
        placeholder="1234 5678"
        state={state}
      />
      <SubmitButton fullWidth pendingLabel="Entrando">
        Entrar con el código
      </SubmitButton>
    </Form>
  )
}

/**
 * The browser offers the passkeys when the email field is focused. Paused
 * while the button's prompt is open: only one ceremony can be pending.
 */
function useEmailFieldPasskeys(paused: boolean) {
  const router = useRouter()
  const available = usePasskeyAutofill()

  useEffect(() => {
    if (!available || paused) return
    void signInWithPasskeyAutofill().then((signedIn) => {
      if (!signedIn) return
      router.replace('/')
      router.refresh()
    })
  }, [available, paused, router])

  return available
}

/** Without the email: the browser offers the passkeys it keeps for Codex. */
function PasskeySignIn({
  onBusyChange,
}: {
  onBusyChange: (busy: boolean) => void
}) {
  const router = useRouter()
  const [failure, setFailure] = useState<string>()
  const [isPending, startTransition] = useTransition()

  if (!usePasskeySupport()) return null

  const onPress = () => {
    onBusyChange(true)
    startTransition(async () => {
      setFailure(undefined)
      const error = await signInWithPasskey()
      if (error) {
        onBusyChange(false)
        return setFailure(error)
      }

      router.replace('/')
      router.refresh()
    })
  }

  return (
    <div className="mt-4.5 flex flex-col gap-3 border-t border-line pt-4.5">
      {failure && <NoticeBox>{failure}</NoticeBox>}
      <Button fullWidth isPending={isPending} onPress={onPress} variant="alt">
        Entrar con llave de acceso
      </Button>
    </div>
  )
}

interface StepProperties {
  email: string
  linkFailed: boolean
  onRestart: (email: string) => void
  webmailUrl?: string
}

function Step({ email, linkFailed, onRestart, webmailUrl }: StepProperties) {
  const [state, action] = useActionState(
    signInAction,
    FormResponse.initialState({ email }),
  )
  const [buttonBusy, setButtonBusy] = useState(false)
  const autofill = useEmailFieldPasskeys(buttonBusy)

  if (state.success) {
    return (
      <Card className="flex flex-col items-start gap-4.5 p-8" role="status">
        <Avatar icon="mail" />
        <Heading as="h1" size="h1-sm">
          Verifica tu correo
        </Heading>
        <p>
          Hemos enviado un enlace de acceso a <b>{state.data.email}</b>. Ábrelo
          en este dispositivo para entrar.
        </p>
        {isIos() && isInstalled() && <CodeForm />}
        {webmailUrl && (
          <LinkButton fullWidth href={webmailUrl} target="_blank">
            Abrir UCOWebMail
          </LinkButton>
        )}
        <Button
          fullWidth
          onPress={() => onRestart(state.data.email ?? '')}
          variant="alt"
        >
          Usar otro correo
        </Button>
        <Muted size="hint">
          ¿No llega? Mira en la carpeta de correo no deseado.
        </Muted>
      </Card>
    )
  }

  return (
    <Card className="p-8">
      <Form
        action={action}
        aria-label="Iniciar sesión"
        className="flex flex-col gap-4.5"
      >
        <Heading as="h1" size="h1-sm">
          Iniciar sesión
        </Heading>
        <Muted>
          Te enviamos un enlace de acceso al correo. No hay contraseña que
          recordar.
        </Muted>
        {linkFailed && (
          <NoticeBox>
            Este enlace ya se ha usado o ha caducado. Escribe tu correo y te
            enviamos otro.
          </NoticeBox>
        )}
        <TextField
          autoComplete={autofill ? 'username webauthn' : undefined}
          autoFocus
          defaultValue={state.data.email}
          label="Email"
          name="email"
          placeholder="Introduce tu email"
          state={state}
          type="email"
        />
        <SubmitButton fullWidth pendingLabel="Enviando">
          Continuar con el email
        </SubmitButton>
        <Muted size="hint">
          Cualquiera puede tener cuenta y escribir reseñas. Para pedir libros,
          un administrador del aula tiene que darte de alta como socio.
        </Muted>
      </Form>
      <PasskeySignIn onBusyChange={setButtonBusy} />
    </Card>
  )
}

interface SignInProperties {
  linkFailed?: boolean
  webmailUrl?: string
}

export function SignIn({ linkFailed = false, webmailUrl }: SignInProperties) {
  const [attempt, setAttempt] = useState({ email: '', number: 0 })

  return (
    <div className="flex flex-col items-center gap-6 pt-6">
      <div className="w-full max-w-110">
        <Step
          email={attempt.email}
          key={attempt.number}
          linkFailed={linkFailed && attempt.number === 0}
          onRestart={(email) =>
            setAttempt((current) => ({ email, number: current.number + 1 }))
          }
          webmailUrl={webmailUrl}
        />
      </div>
      <Link href="/">Seguir como visitante y ver el catálogo</Link>
    </div>
  )
}
