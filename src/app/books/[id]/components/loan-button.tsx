'use client'

import type { ButtonProperties } from '@/components/ui/button'
import { Form, SubmitButton } from '@/components/ui/form'
import { notifyError, notifySuccess } from '@/components/ui/notices'
import { loanAction } from '@/core/loan/infrastructure/actions/loan-actions'
import { FormResponse } from '@/lib/zod/form-response'

interface LoanButtonProperties {
  action: 'loan' | 'return'
  bookId: string
  children: string
  variant?: ButtonProperties['variant']
}

export function LoanButton({
  action,
  bookId,
  children,
  variant,
}: LoanButtonProperties) {
  // The page changes with the answer and this button goes away: notify here
  async function submit(data: FormData) {
    const result = await loanAction(
      FormResponse.initialState({ action, bookId }),
      data,
    )

    if (result.success) notifySuccess(result.message)
    else notifyError(result.errors?.[0]?.message ?? 'Error')
  }

  return (
    <Form action={submit}>
      <input name="action" type="hidden" value={action} />
      <input name="bookId" type="hidden" value={bookId} />
      <SubmitButton pendingLabel="Enviando" variant={variant}>
        {children}
      </SubmitButton>
    </Form>
  )
}
