'use client'

import Link from 'next/link'
import { useActionState, useState } from 'react'

import { signInAction } from '@/app/(auth)/actions/sign-in-action'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { TextField } from '@/components/ui/fields'
import { Form, SubmitButton } from '@/components/ui/form'
import { Heading, Muted } from '@/components/ui/text'
import { FormResponse } from '@/lib/zod/form-response'

interface StepProperties {
  email: string
  onRestart: (email: string) => void
}

function Step({ email, onRestart }: StepProperties) {
  const [state, action] = useActionState(
    signInAction,
    FormResponse.initialState({ email }),
  )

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
        <TextField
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
    </Card>
  )
}

export function SignIn() {
  const [attempt, setAttempt] = useState({ email: '', number: 0 })

  return (
    <div className="flex flex-col items-center gap-6 pt-6">
      <div className="w-full max-w-110">
        <Step
          email={attempt.email}
          key={attempt.number}
          onRestart={(email) =>
            setAttempt((current) => ({ email, number: current.number + 1 }))
          }
        />
      </div>
      <Link href="/">Seguir como visitante y ver el catálogo</Link>
    </div>
  )
}
