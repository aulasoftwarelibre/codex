'use client'

import { Button, Card } from '@heroui/react'
import { useActionState } from 'react'

import { BookViewForm } from '@/app/books/components/book-view-form'
import { SubmitButton } from '@/components/form/submit-button'
import type { BookResponse } from '@/core/book/dto/responses/book.response'
import type { ScanResolution } from '@/core/book/infrastructure/actions/scan-book'
import { loanAction } from '@/core/loan/infrastructure/actions/loan-actions'
import { FormResponse } from '@/lib/zod/form-response'

interface ScanResultProperties {
  onRestart: () => void
  resolution: Exclude<ScanResolution, { kind: 'invalid' }>
}

const NOTICES = {
  'already-loaned': 'Este libro ya está prestado.',
  'not-in-catalog': 'Este libro no está en el catálogo.',
  'only-members': 'Solo los socios pueden pedir libros prestados.',
  unauthenticated: 'Inicie sesión para escanear libros.',
} as const

function BookSummary({ book }: { book: BookResponse }) {
  return (
    <div className="flex gap-4">
      {/* biome-ignore lint/performance/noImgElement: cover served by Codex */}
      <img
        alt={`Portada de ${book.title}`}
        className="h-40 w-auto"
        src={book.image}
      />
      <div className="flex flex-col gap-1">
        <h2 className="text-xl font-bold">{book.title}</h2>
        <p className="text-sm text-muted">{book.authors.join(', ')}</p>
        {book.loan?.user && (
          <p className="text-sm">Prestado a {book.loan.user.name}</p>
        )}
      </div>
    </div>
  )
}

function LoanForm({
  action,
  book,
  onBehalf = false,
  onRestart,
}: {
  action: 'loan' | 'return'
  book: BookResponse
  onBehalf?: boolean
  onRestart: () => void
}) {
  const [state, submit] = useActionState(
    loanAction,
    FormResponse.initialState({ action, bookId: book.id }),
  )

  if (state.success) {
    return (
      <>
        <p role="status">{state.message}</p>
        <Button onPress={onRestart}>Escanear otro</Button>
      </>
    )
  }

  const label = onBehalf
    ? 'Devolver en nombre de su prestatario'
    : action === 'return'
      ? 'Devolver'
      : 'Pedir prestado'

  return (
    <form action={submit} className="flex flex-col gap-4">
      <input name="bookId" type="hidden" value={book.id} />
      <input name="action" type="hidden" value={action} />
      {onBehalf && (
        <p className="text-sm text-danger" role="note">
          Este libro lo tiene {book.loan?.user?.name}. Va a devolverlo en su
          nombre.
        </p>
      )}
      {state.errors.length > 0 && (
        <p className="text-sm text-danger" role="alert">
          {state.errors[0]?.message}
        </p>
      )}
      <SubmitButton variant={onBehalf ? 'danger' : 'primary'}>
        {label}
      </SubmitButton>
    </form>
  )
}

export function ScanResult({ onRestart, resolution }: ScanResultProperties) {
  return (
    <Card className="p-4">
      <Card.Content className="flex flex-col gap-4">
        {renderBody(resolution, onRestart)}
      </Card.Content>
    </Card>
  )
}

function renderBody(
  resolution: ScanResultProperties['resolution'],
  onRestart: () => void,
) {
  switch (resolution.kind) {
    case 'register': {
      return (
        <>
          <h1 className="text-2xl font-extrabold">Registrar libro</h1>
          <BookViewForm onSaved={onRestart} prefill={resolution.prefill} />
          <Button onPress={onRestart} variant="secondary">
            Cancelar
          </Button>
        </>
      )
    }
    case 'borrow': {
      return (
        <>
          <BookSummary book={resolution.book} />
          <LoanForm
            action="loan"
            book={resolution.book}
            onRestart={onRestart}
          />
          <Button onPress={onRestart} variant="secondary">
            Cancelar
          </Button>
        </>
      )
    }
    case 'return':
    case 'return-on-behalf': {
      return (
        <>
          <BookSummary book={resolution.book} />
          <LoanForm
            action="return"
            book={resolution.book}
            onBehalf={resolution.kind === 'return-on-behalf'}
            onRestart={onRestart}
          />
          <Button onPress={onRestart} variant="secondary">
            Cancelar
          </Button>
        </>
      )
    }
    default: {
      return (
        <>
          {'book' in resolution && <BookSummary book={resolution.book} />}
          <p role="status">{NOTICES[resolution.kind]}</p>
          <Button onPress={onRestart}>Escanear otro</Button>
        </>
      )
    }
  }
}
