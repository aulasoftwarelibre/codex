'use client'

import { Separator } from '@heroui/react'
import { redirect } from 'next/navigation'
import { useActionState, useEffect } from 'react'
import { ulid } from 'ulid'

import { InputForm } from '@/components/form/input-form'
import { SubmitButton } from '@/components/form/submit-button'
import { showToast } from '@/components/form/toast'
import type { BookResponse } from '@/core/book/dto/responses/book.response'
import { createBook } from '@/core/book/infrastructure/actions/create-book'
import { editBook } from '@/core/book/infrastructure/actions/edit-book'
import { shrinkImage } from '@/lib/utils/shrink-image'
import { FormResponse } from '@/lib/zod/form-response'

interface BookFormProperties {
  book?: BookResponse
}

function useController(properties: BookFormProperties) {
  const { book } = properties

  const formData = {
    authors: book?.authors.join(', ') ?? '',
    id: book?.id ?? ulid(),
    title: book?.title ?? '',
  }

  const formState = useActionState(
    book ? editBook : createBook,
    FormResponse.initialState(formData),
  )

  return { ...properties, formState }
}

export function BookViewForm(properties: BookFormProperties) {
  const { book, formState } = useController(properties)
  const [state, action] = formState

  useEffect(() => {
    if (state?.success) {
      showToast(state.message)
      redirect(`/books/${state.data.id}`)
    }
  }, [state])

  const coverError = state.success
    ? undefined
    : state.errors.find((error) => error.path[0] === 'cover')?.message

  async function submit(formData: FormData) {
    const cover = formData.get('cover')

    if (cover instanceof File && cover.size > 0) {
      formData.set('cover', await shrinkImage(cover))
    }

    action(formData)
  }

  return (
    <form action={submit} className="flex flex-col gap-4" noValidate>
      <input name="id" type="hidden" value={state.data.id} />
      <InputForm
        defaultValue={state.data.title}
        isRequired
        label="Título"
        name="title"
        state={state}
      />
      <InputForm
        defaultValue={state.data.authors}
        description="Separados por comas"
        isRequired
        label="Autores"
        name="authors"
        state={state}
      />
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium" htmlFor="cover">
          Portada
        </label>
        <input
          accept="image/*"
          aria-invalid={!!coverError}
          className="text-sm"
          id="cover"
          name="cover"
          type="file"
        />
        <span className="text-xs text-muted">
          {book
            ? 'Elija una foto o un archivo para cambiar la portada actual'
            : 'Haga una foto o elija un archivo (opcional)'}
        </span>
        {coverError && (
          <span className="text-sm text-danger">{coverError}</span>
        )}
      </div>
      <Separator className="col-span-1 md:col-span-2" />
      <div className="flex flex-row-reverse">
        <SubmitButton />
      </div>
    </form>
  )
}
