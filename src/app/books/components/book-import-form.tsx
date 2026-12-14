'use client'

import { Separator } from '@heroui/react'
import { redirect } from 'next/navigation'
import { useActionState, useEffect } from 'react'

import { InputForm } from '@/components/form/input-form'
import { SubmitButton } from '@/components/form/submit-button'
import { showToast } from '@/components/form/toast'
import { importBook } from '@/core/book/infrastructure/actions/import-book'
import { FormResponse } from '@/lib/zod/form-response'

export function BookImportForm() {
  const formData = {
    asin: '',
    id: '',
  }

  const [state, action] = useActionState(
    importBook,
    FormResponse.initialState(formData),
  )

  useEffect(() => {
    if (state?.success) {
      showToast(state.message)
      redirect(`/books/${state.data.id}`)
    }
  }, [state])

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <input name="id" type="hidden" value={state.data.id} />
      <InputForm
        defaultValue={state.data.asin}
        isRequired
        label="ASIN"
        name="asin"
        state={state}
      />
      <Separator className="col-span-1 md:col-span-2" />
      <div className="flex flex-row-reverse">
        <SubmitButton />
      </div>
    </form>
  )
}
