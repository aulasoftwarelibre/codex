'use client'

import { Separator } from '@heroui/react'
import { redirect } from 'next/navigation'
import {
  type FormEvent,
  startTransition,
  useActionState,
  useEffect,
  useState,
} from 'react'
import { ulid } from 'ulid'

import { InputForm } from '@/components/form/input-form'
import { SubmitButton } from '@/components/form/submit-button'
import { notifySuccess } from '@/components/ui/notices'
import { Cover } from '@/core/book/domain/model/cover'
import type { BookResponse } from '@/core/book/dto/responses/book.response'
import {
  type CreateBookForm,
  createBook,
} from '@/core/book/infrastructure/actions/create-book'
import { editBook } from '@/core/book/infrastructure/actions/edit-book'
import { shrinkImage } from '@/lib/utils/shrink-image'
import { FormResponse } from '@/lib/zod/form-response'

export interface BookPrefill {
  authors: string
  coverUrl: string
  isbn: string
  title: string
}

interface BookFormProperties {
  book?: BookResponse
  onSaved?: (bookId: string) => void
  prefill?: BookPrefill
}

function useController(properties: BookFormProperties) {
  const { book, prefill } = properties

  const formData = {
    authors: book?.authors.join(', ') ?? prefill?.authors ?? '',
    coverUrl: prefill?.coverUrl ?? '',
    id: book?.id ?? ulid(),
    isbn: prefill?.isbn ?? '',
    title: book?.title ?? prefill?.title ?? '',
  }

  const save: typeof createBook = book ? editBook : createBook
  const formState = useActionState(
    save,
    FormResponse.initialState<CreateBookForm>(formData),
  )

  return { ...properties, formState }
}

export function BookViewForm(properties: BookFormProperties) {
  const { book, formState, onSaved } = useController(properties)
  const [state, action] = formState

  useEffect(() => {
    if (state?.success) {
      notifySuccess(state.message)

      if (onSaved) {
        onSaved(state.data.id)
      } else {
        redirect(`/books/${state.data.id}`)
      }
    }
  }, [state, onSaved])

  const [uploadError, setUploadError] = useState<string>()
  const coverError =
    uploadError ??
    (state.success
      ? undefined
      : state.errors.find((error) => error.path[0] === 'cover')?.message)

  async function submit(formData: FormData) {
    const cover = formData.get('cover')

    if (cover instanceof File && cover.size > 0) {
      const image = await shrinkImage(cover)

      if (image.size > Cover.MAX_BYTES) {
        startTransition(() =>
          setUploadError(
            'La portada es demasiado grande o no se puede leer. Elija una imagen JPEG, PNG o WebP.',
          ),
        )
        return
      }

      formData.set('cover', image)
    }

    startTransition(() => {
      setUploadError(undefined)
      action(formData)
    })
  }

  // Form actions reset the fields when they end, which would lose the typed data
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    startTransition(() => submit(formData))
  }

  return (
    <form
      action={submit}
      className="flex flex-col gap-4"
      noValidate
      onSubmit={handleSubmit}
    >
      <input name="id" type="hidden" value={state.data.id} />
      {!book && (
        <>
          <input name="coverUrl" type="hidden" value={state.data.coverUrl} />
          <InputForm
            defaultValue={state.data.isbn}
            description="Opcional. Déjelo vacío si el libro no tiene ISBN"
            label="ISBN"
            name="isbn"
            state={state}
          />
        </>
      )}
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
        {!book && state.data.coverUrl && (
          // biome-ignore lint/performance/noImgElement: external preview, not stored yet
          <img
            alt="Portada encontrada"
            className="h-40 w-auto self-start"
            src={state.data.coverUrl}
          />
        )}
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
