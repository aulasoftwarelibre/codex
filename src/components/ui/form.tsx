'use client'

import { type FormEvent, type ReactNode, useTransition } from 'react'
import { ProgressBar, Form as RACForm } from 'react-aria-components'
import { useFormStatus } from 'react-dom'

import { Button, type ButtonProperties } from '@/components/ui/button'

interface FormProperties {
  /** A server action, or the one `useActionState` returns. */
  action: (data: FormData) => void | Promise<void>
  'aria-label'?: string
  children: ReactNode
  className?: string
  id?: string
}

/** The server validates: errors come back in the form response. */
export function Form({ action, ...rest }: FormProperties) {
  const [isPending, startTransition] = useTransition()

  // Form actions reset the fields when they end, which would lose the typed data
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    event.stopPropagation()
    if (isPending) return

    const data = new FormData(event.currentTarget)
    startTransition(() => action(data))
  }

  return (
    <RACForm
      {...rest}
      action={action}
      onSubmit={submit}
      validationBehavior="aria"
    />
  )
}

export type SubmitButtonProperties = Omit<
  ButtonProperties,
  'children' | 'isPending' | 'type'
> & {
  children: ReactNode
  pendingLabel?: string
}

/** Shows by itself that the form around it is being sent. */
export function SubmitButton({
  children,
  pendingLabel = 'Guardando',
  ...rest
}: SubmitButtonProperties) {
  const { pending } = useFormStatus()

  return (
    <Button {...rest} isPending={pending} type="submit">
      {pending && (
        <ProgressBar
          aria-label={pendingLabel}
          className="spinner"
          isIndeterminate
        />
      )}
      {children}
    </Button>
  )
}
