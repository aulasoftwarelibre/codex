'use client'

import { Card, Separator } from '@heroui/react'
import { redirect } from 'next/navigation'
import { useActionState, useEffect, useState } from 'react'

import { BookViewForm } from '@/app/books/components/book-view-form'
import { InputForm } from '@/components/form/input-form'
import { SubmitButton } from '@/components/form/submit-button'
import { notifySuccess } from '@/components/ui/notices'
import {
  type LookupBookForm,
  lookupBook,
} from '@/core/book/infrastructure/actions/lookup-book'
import { FormResponse } from '@/lib/zod/form-response'

export function BookRegistration() {
  const [state, action] = useActionState(
    lookupBook,
    FormResponse.initialState<LookupBookForm>({ isbn: '' }),
  )

  const bookId = state.success ? state.data.bookId : undefined

  useEffect(() => {
    if (bookId) {
      notifySuccess('Este libro ya está registrado.')
      redirect(`/books/${bookId}`)
    }
  }, [bookId])

  // A failed lookup must not reset the registration form
  const [found, setFound] = useState<LookupBookForm>()

  if (state.success && !bookId && state.data !== found) setFound(state.data)

  return (
    <>
      <Card className="grid grid-cols-1 items-start p-4 lg:grid-cols-3 xl:grid-cols-4">
        <Card.Header>
          <h1 className="text-2xl font-extrabold">Buscar un libro por ISBN</h1>
        </Card.Header>
        <Card.Content className="col-span-1 lg:col-span-2 xl:col-span-3">
          <form
            action={action}
            className="flex flex-col gap-4"
            data-testid="isbn-form"
            noValidate
          >
            <InputForm
              defaultValue={state.data.isbn}
              isRequired
              label="ISBN"
              name="isbn"
              state={state}
            />
            <div className="flex flex-row-reverse">
              <SubmitButton />
            </div>
          </form>
        </Card.Content>
      </Card>

      <div className="grid grid-cols-3 place-items-center gap-4">
        <Separator />
        <span className="place-self-center">o</span>
        <Separator />
      </div>

      <Card className="grid grid-cols-1 items-start p-4 lg:grid-cols-3 xl:grid-cols-4">
        <Card.Header>
          <h1 className="text-2xl font-extrabold">Añadir un nuevo libro</h1>
        </Card.Header>
        <Card.Content className="col-span-1 lg:col-span-2 xl:col-span-3">
          <BookViewForm
            key={found?.isbn ?? 'manual'}
            prefill={
              found && {
                authors: found.authors ?? '',
                coverUrl: found.coverUrl ?? '',
                isbn: found.isbn,
                title: found.title ?? '',
              }
            }
          />
        </Card.Content>
      </Card>
    </>
  )
}
