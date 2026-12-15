'use client'

import { type ReactNode, useActionState, useEffect, useState } from 'react'
import { ulid } from 'ulid'

import {
  RestoreBook,
  withdrawalReasons,
} from '@/app/admin/books/components/withdraw-book'
import { BookFields } from '@/app/books/components/book-fields'
import { BookCover } from '@/components/ui/book-cover'
import { Button, LinkButton } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Form, SubmitButton } from '@/components/ui/form'
import { NoticeBox } from '@/components/ui/notice-box'
import { notifyError, notifySuccess } from '@/components/ui/notices'
import { Rating } from '@/components/ui/rating'
import { StatusLabel } from '@/components/ui/status-label'
import { Heading, Muted } from '@/components/ui/text'
import {
  type BookResponse,
  GENERIC_COVER,
} from '@/core/book/dto/responses/book.response'
import {
  type CreateBookForm,
  createBook,
} from '@/core/book/infrastructure/actions/create-book'
import type {
  ScanPrefill,
  ScanResolution,
  ScanScore,
} from '@/core/book/infrastructure/actions/scan-book'
import { loanAction } from '@/core/loan/infrastructure/actions/loan-actions'
import { longDate } from '@/lib/utils/dates'
import { FormResponse, fieldError } from '@/lib/zod/form-response'

type Shown = Exclude<ScanResolution, { kind: 'invalid' }>
type Found = Extract<Shown, { book: BookResponse }>

interface ScanResultProperties {
  onRestart: () => void
  resolution: Shown
}

const COVER = 'w-24 flex-none'

function Status({ onLoan }: { onLoan: boolean }) {
  return (
    <StatusLabel className="self-start" tone={onLoan ? 'out' : 'ok'}>
      {onLoan ? 'Prestado' : 'Disponible'}
    </StatusLabel>
  )
}

function BookSummary({
  book,
  score,
}: {
  book: BookResponse
  score: ScanScore
}) {
  const image = book.image === GENERIC_COVER ? undefined : book.image

  return (
    <div className="flex items-start gap-4">
      <BookCover
        book={{ ...book, image }}
        className={COVER}
        onLoan={!!book.loan}
        sizes="96px"
      />
      <div>
        <Heading as="h2">{book.title}</Heading>
        <Muted>{book.authors.join(', ')}</Muted>
        <Rating
          average={score.average}
          className="mt-2"
          reviews={score.reviews}
          size="md"
        />
      </div>
    </div>
  )
}

const LOAN_LABELS = {
  borrow: 'Pedir prestado',
  return: 'Devolver',
  'return-on-behalf': 'Devolver en su nombre',
} as const

function Notice({ resolution }: { resolution: Found }) {
  const borrower = resolution.book.loan?.user?.name

  switch (resolution.kind) {
    case 'already-loaned': {
      return (
        <p role="status">
          {borrower
            ? `Este libro ya lo tiene ${borrower}.`
            : 'Este libro ya está prestado.'}
        </p>
      )
    }
    case 'only-members': {
      return (
        <NoticeBox>
          Solo los socios pueden pedir libros prestados. Pide a un administrador
          del aula que te dé de alta.
        </NoticeBox>
      )
    }
    case 'return-on-behalf': {
      return (
        <NoticeBox>
          Este libro lo tiene {borrower}. Vas a devolverlo en su nombre.
        </NoticeBox>
      )
    }
    default: {
      return null
    }
  }
}

function FoundBook({
  onRestart,
  resolution,
}: {
  onRestart: () => void
  resolution: Found
}) {
  const { book, kind, score } = resolution
  const label =
    kind in LOAN_LABELS
      ? LOAN_LABELS[kind as keyof typeof LOAN_LABELS]
      : undefined
  const action = kind === 'borrow' ? 'loan' : 'return'
  const [state, submit] = useActionState(
    loanAction,
    FormResponse.initialState({ action, bookId: book.id }),
  )
  const onLoan = state.success ? action === 'loan' : !!book.loan

  useEffect(() => {
    if (!state.success && state.errors[0]) notifyError(state.errors[0].message)
  }, [state])

  return (
    <Card className="flex flex-col gap-4 p-6">
      <Status onLoan={onLoan} />
      <BookSummary book={book} score={score} />
      {state.success ? (
        <p role="status">{state.message}</p>
      ) : (
        <>
          <Notice resolution={resolution} />
          {label && (
            <Form
              action={submit}
              aria-label={label}
              className="flex flex-col gap-4"
            >
              <input name="bookId" type="hidden" value={book.id} />
              <input name="action" type="hidden" value={action} />
              <SubmitButton fullWidth pendingLabel="Guardando">
                {label}
              </SubmitButton>
            </Form>
          )}
        </>
      )}
      <div className="flex flex-wrap gap-3">
        <LinkButton className="flex-1" href={`/books/${book.id}`} variant="alt">
          Ver ficha
        </LinkButton>
        <Button className="flex-1" onPress={onRestart} variant="alt">
          Escanear otro
        </Button>
      </div>
    </Card>
  )
}

function WithdrawnBook({
  onRestart,
  resolution,
}: {
  onRestart: () => void
  resolution: Found
}) {
  const { book, score } = resolution
  const [restored, setRestored] = useState(false)
  const { withdrawal } = book

  return (
    <Card className="flex flex-col gap-4 p-6">
      <StatusLabel className="self-start" tone={restored ? 'ok' : undefined}>
        {restored ? 'Disponible' : 'De baja'}
      </StatusLabel>
      <BookSummary book={book} score={score} />
      {!restored && withdrawal && (
        <NoticeBox>
          Dado de baja el {longDate(withdrawal.at)}. Motivo:{' '}
          {withdrawalReasons[withdrawal.reason]}.
          {withdrawal.note ? ` ${withdrawal.note}` : ''}
        </NoticeBox>
      )}
      {!restored && (
        <RestoreBook
          bookId={book.id}
          className="w-full"
          onRestored={() => setRestored(true)}
          size="md"
        />
      )}
      <div className="flex flex-wrap gap-3">
        <LinkButton className="flex-1" href={`/books/${book.id}`} variant="alt">
          Ver ficha
        </LinkButton>
        <Button className="flex-1" onPress={onRestart} variant="alt">
          Escanear otro
        </Button>
      </div>
    </Card>
  )
}

function RegisterBook({
  onDone,
  prefill,
}: {
  onDone: () => void
  prefill: ScanPrefill
}) {
  const [id] = useState(ulid)
  const [state, action] = useActionState(
    createBook,
    FormResponse.initialState<CreateBookForm>({ ...prefill, id }),
  )
  // The fields only show their own errors
  const error =
    fieldError(state, 'isbn') ??
    fieldError(state, 'cover') ??
    fieldError(state, 'general')

  useEffect(() => {
    if (state.success) {
      notifySuccess(state.message)
      onDone()
    } else if (error) {
      notifyError(error)
    }
  }, [state, error, onDone])

  return (
    <Card className="p-6">
      <Form
        action={action}
        aria-label="Añadir este libro"
        className="flex flex-col gap-4"
      >
        <StatusLabel className="self-start">No está en el catálogo</StatusLabel>
        <Heading as="h2">Añadir este libro</Heading>
        <Muted>
          Hemos encontrado estos datos con el ISBN. Revísalos antes de guardar.
        </Muted>
        <input name="id" type="hidden" value={id} />
        <input name="isbn" type="hidden" value={prefill.isbn} />
        <input name="coverUrl" type="hidden" value={prefill.coverUrl} />
        <div className="flex items-start gap-4">
          <BookCover
            book={{
              authors: prefill.authors.split(', '),
              id: prefill.isbn,
              image: prefill.coverUrl || undefined,
              title: prefill.title,
            }}
            className={COVER}
            sizes="96px"
            unoptimized
          />
          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <BookFields state={state} values={state.data} />
          </div>
        </div>
        <SubmitButton fullWidth>Añadir al catálogo</SubmitButton>
        <Button fullWidth onPress={onDone} variant="alt">
          Descartar y escanear otro
        </Button>
        <Muted size="hint">
          Solo los administradores pueden añadir libros.
        </Muted>
      </Form>
    </Card>
  )
}

function Message({
  children,
  onRestart,
  status,
}: {
  children: ReactNode
  onRestart: () => void
  status: string
}) {
  return (
    <Card className="flex flex-col gap-4 p-6">
      <StatusLabel className="self-start">{status}</StatusLabel>
      {children}
      <Button fullWidth onPress={onRestart} variant="alt">
        Escanear otro
      </Button>
    </Card>
  )
}

export function ScanResult({ onRestart, resolution }: ScanResultProperties) {
  switch (resolution.kind) {
    case 'register': {
      return <RegisterBook onDone={onRestart} prefill={resolution.prefill} />
    }
    case 'not-in-catalog': {
      return (
        <Message onRestart={onRestart} status="No está en el catálogo">
          <p role="status">Este libro no está en el catálogo.</p>
        </Message>
      )
    }
    case 'unauthenticated': {
      return (
        <Card className="flex flex-col gap-4 p-6">
          <p role="status">Inicia sesión para escanear libros.</p>
          <LinkButton fullWidth href="/signin">
            Iniciar sesión
          </LinkButton>
        </Card>
      )
    }
    case 'withdrawn': {
      return <WithdrawnBook onRestart={onRestart} resolution={resolution} />
    }
    default: {
      return <FoundBook onRestart={onRestart} resolution={resolution} />
    }
  }
}
