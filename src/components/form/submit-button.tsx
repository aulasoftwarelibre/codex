'use client'

import { Button, cn, Spinner } from '@heroui/react'
import type React from 'react'
import { useFormStatus } from 'react-dom'

export type SubmitButtonProperties = Omit<
  React.ComponentProps<typeof Button>,
  'className'
> & { className?: string }

export function SubmitButton(properties: SubmitButtonProperties) {
  const { pending } = useFormStatus()
  const { children = 'Enviar', className, ...rest } = properties

  return (
    <Button
      isPending={pending}
      type="submit"
      variant="primary"
      {...rest}
      className={cn('rounded-none', className)}
    >
      {({ isPending }) => (
        <>
          {isPending && <Spinner color="current" size="sm" />}
          {children}
        </>
      )}
    </Button>
  )
}
