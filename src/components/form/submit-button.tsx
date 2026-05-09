'use client'

import { Button } from '@heroui/button'
import React from 'react'
import { useFormStatus } from 'react-dom'

export type SubmitButtonProperties = React.ComponentProps<typeof Button>

export function SubmitButton(properties: SubmitButtonProperties) {
  const { pending } = useFormStatus()
  const { children = 'Enviar' } = properties

  return (
    <>
      <Button
        aria-disabled={pending}
        color="primary"
        isLoading={pending}
        radius="none"
        type="submit"
        {...properties}
      >
        {children}
      </Button>
    </>
  )
}
