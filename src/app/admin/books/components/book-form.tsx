'use client'

import {
  startTransition,
  useActionState,
  useEffect,
  useEffectEvent,
  useState,
  useTransition,
} from 'react'
import { ulid } from 'ulid'
import { RestoreBook } from '@/app/admin/books/components/withdraw-book'
import { BookFields, type BookTexts } from '@/app/books/components/book-fields'
import { BookCover } from '@/components/ui/book-cover'
import { Button } from '@/components/ui/button'
import { TextField } from '@/components/ui/fields'
import { FileField } from '@/components/ui/file-field'
import { Form, SubmitButton } from '@/components/ui/form'
import { notifyError, notifySuccess } from '@/components/ui/notices'
import { PanelActions } from '@/components/ui/side-panel'
import { Cover } from '@/core/book/domain/model/cover'
import {
  type BookResponse,
  GENERIC_COVER,
} from '@/core/book/dto/responses/book.response'
import {
  type CreateBookForm,
  createBook,
} from '@/core/book/infrastructure/actions/create-book'
import { editBook } from '@/core/book/infrastructure/actions/edit-book'
import { lookupBook } from '@/core/book/infrastructure/actions/lookup-book'
import { shrinkImage } from '@/lib/utils/shrink-image'
import { FormResponse, fieldError } from '@/lib/zod/form-response'

const OTHER_BOOK = 'Ya existe otro libro con este ISBN.'
const NOTHING_FOUND = 'No hemos encontrado datos para este ISBN.'
const TOO_LARGE =
  'La portada es demasiado grande o no se puede leer. Elige una imagen JPEG, PNG o WebP.'

interface BookFormProperties {
  /** Without it, the form registers a new book. */
  book?: BookResponse
  onCancel: () => void
  onSaved: (bookId: string) => void
}

type Values = BookTexts & { coverUrl: string; isbn: string }

function storedImage(book?: BookResponse) {
  return book && book.image !== GENERIC_COVER ? book.image : undefined
}

export function BookForm({ book, onCancel, onSaved }: BookFormProperties) {
  const [id] = useState(() => book?.id ?? ulid())
  const [values, setValues] = useState<Values>({
    authors: book?.authors.join(', ') ?? '',
    coverUrl: '',
    isbn: book?.isbn ?? '',
    title: book?.title ?? '',
  })
  const change = (patch: Partial<Values>) =>
    setValues((current) => ({ ...current, ...patch }))

  const [state, action] = useActionState<
    FormResponse<CreateBookForm>,
    FormData
  >(book ? editBook : createBook, FormResponse.initialState({ ...values, id }))

  const saved = useEffectEvent((response: typeof state) => {
    if (response.success) {
      notifySuccess(response.message)
      onSaved(response.data.id)
      return
    }
    const general = fieldError(response, 'general')
    if (general) notifyError(general)
  })

  useEffect(() => saved(state), [state])

  const [photo, setPhoto] = useState<string>()
  const [uploadError, setUploadError] = useState<string>()

  useEffect(
    () => () => {
      if (photo) URL.revokeObjectURL(photo)
    },
    [photo],
  )

  function choose(file: File | undefined) {
    setUploadError(undefined)
    setPhoto(file && file.size > 0 ? URL.createObjectURL(file) : undefined)
  }

  async function submit(formData: FormData) {
    const cover = formData.get('cover')

    if (cover instanceof File && cover.size > 0) {
      const image = await shrinkImage(cover)

      if (image.size > Cover.MAX_BYTES) {
        setUploadError(TOO_LARGE)
        return
      }

      formData.set('cover', image)
    }

    setUploadError(undefined)
    startTransition(() => action(formData))
  }

  const [lookupMessage, setLookupMessage] = useState<{
    error?: string
    hint?: string
    withdrawn?: string
  }>({})
  const [isLooking, startLookup] = useTransition()

  function lookup() {
    startLookup(async () => {
      const data = new FormData()
      data.set('isbn', values.isbn)
      if (book) data.set('id', book.id)

      const result = await lookupBook(
        FormResponse.initialState({ isbn: values.isbn }),
        data,
      )

      if (!result.success) {
        setLookupMessage({
          error: fieldError(result, 'isbn') ?? result.errors[0]?.message,
        })
        return
      }
      if (result.data.bookId && result.data.withdrawn) {
        setLookupMessage({ withdrawn: result.data.bookId })
        return
      }
      if (result.data.bookId) {
        setLookupMessage({ error: OTHER_BOOK })
        return
      }

      const { authors, coverUrl, isbn, title } = result.data
      const found = !!(authors || coverUrl || title)

      setLookupMessage(found ? {} : { hint: NOTHING_FOUND })
      setValues((current) => ({
        authors: authors || current.authors,
        coverUrl: coverUrl || current.coverUrl,
        isbn,
        title: title || current.title,
      }))
    })
  }

  const isbnState = lookupMessage.error
    ? FormResponse.custom(['isbn'], lookupMessage.error, {})
    : state
  const image = photo ?? (values.coverUrl || storedImage(book))

  return (
    <Form action={submit} aria-label={book ? 'Editar libro' : 'Añadir libro'}>
      <input name="id" type="hidden" value={id} />
      <input name="coverUrl" type="hidden" value={values.coverUrl} />
      <FileField
        accept="image/*"
        buttonLabel="Cambiar"
        error={uploadError ?? fieldError(state, 'cover')}
        hint="JPEG, PNG o WebP, o una foto hecha con el móvil"
        label="Portada"
        media={
          <BookCover
            book={{
              authors: [values.authors.split(',')[0]?.trim() ?? ''],
              id,
              image,
              title: values.title,
            }}
            sizes="96px"
            unoptimized={image !== storedImage(book)}
          />
        }
        name="cover"
        onChange={choose}
      />
      <TextField
        action={
          <Button
            isPending={isLooking}
            onPress={lookup}
            size="sm"
            variant="alt"
          >
            Buscar datos
          </Button>
        }
        hint={
          lookupMessage.withdrawn ? (
            <>
              Este libro está dado de baja.{' '}
              <RestoreBook
                bookId={lookupMessage.withdrawn}
                onRestored={() => onSaved(lookupMessage.withdrawn as string)}
              />
            </>
          ) : (
            lookupMessage.hint
          )
        }
        label="ISBN"
        name="isbn"
        onChange={(isbn) => {
          setLookupMessage({})
          change({ isbn })
        }}
        state={isbnState}
        value={values.isbn}
      />
      <BookFields onChange={change} state={state} values={values} />
      <PanelActions>
        <Button onPress={onCancel} size="sm" variant="alt">
          Cancelar
        </Button>
        <SubmitButton size="sm">Guardar</SubmitButton>
      </PanelActions>
    </Form>
  )
}
