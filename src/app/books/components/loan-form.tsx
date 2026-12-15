'use client'

import { useFormStatus } from 'react-dom'

import { Button, type ButtonProperties } from '@/components/ui/button'
import { notifyError, notifySuccess } from '@/components/ui/notices'
import { loanAction } from '@/core/loan/infrastructure/actions/loan-actions'
import { FormResponse } from '@/lib/zod/form-response'

const labels = { loan: 'Pedir prestado', return: 'Devolver' } as const

interface LoanFormProperties {
  action: 'loan' | 'return'
  bookId: string
  fullWidth?: boolean
  /** Instead of "Pedir prestado" or "Devolver". */
  label?: string
  size?: ButtonProperties['size']
  variant?: ButtonProperties['variant']
}

function Submit({
  action,
  fullWidth,
  label = labels[action],
  size = 'sm',
  variant = action === 'loan' ? 'primary' : 'alt',
}: Omit<LoanFormProperties, 'bookId'>) {
  const { pending } = useFormStatus()

  return (
    <Button
      fullWidth={fullWidth}
      isPending={pending}
      size={size}
      type="submit"
      variant={variant}
    >
      {label}
    </Button>
  )
}

/** Borrows or returns, and tells the person what happened. */
export function LoanForm({ bookId, ...look }: LoanFormProperties) {
  const { action, fullWidth } = look

  async function submit(formData: FormData) {
    const result = await loanAction(
      FormResponse.initialState({ action, bookId }),
      formData,
    )

    if (result.success) {
      notifySuccess(result.message)
    } else {
      notifyError(result.errors[0]?.message ?? 'Error')
    }
  }

  return (
    <form action={submit} className={fullWidth ? 'w-full' : undefined}>
      <input name="bookId" type="hidden" value={bookId} />
      <input name="action" type="hidden" value={action} />
      <Submit {...look} />
    </form>
  )
}
