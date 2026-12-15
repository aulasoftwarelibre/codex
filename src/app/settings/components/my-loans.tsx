'use client'

import { useState } from 'react'

import { LoanForm } from '@/app/books/components/loan-form'
import { LoanRow, LoanRows } from '@/components/ui/book-tile'
import { TextButton } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { StatusLabel } from '@/components/ui/status-label'
import { Heading, Muted } from '@/components/ui/text'
import type {
  MyLoanHistoryResponse,
  MyLoanResponse,
} from '@/core/loan/dto/responses/my-loans.response'
import { pluralize } from '@/lib/utils/pluralize'

const zone = 'Europe/Madrid'
const since = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'long',
  timeZone: zone,
})
const full = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'long',
  timeZone: zone,
  year: 'numeric',
})

interface MyLoansProperties {
  history: readonly MyLoanHistoryResponse[]
  loans: readonly MyLoanResponse[]
}

/** The loans of the person: the ones open, to return, and the past ones. */
export function MyLoans({ history, loans }: MyLoansProperties) {
  const [showHistory, setShowHistory] = useState(false)

  return (
    <Card
      as="section"
      aria-label="Mis préstamos"
      className="p-6"
      id="mis-prestamos"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <Heading as="h2">Mis préstamos</Heading>
        <StatusLabel dot={false} tone="out">
          {pluralize(loans.length, 'abierto', 'abiertos')}
        </StatusLabel>
      </div>
      {loans.length === 0 ? (
        <Muted>No tienes ningún libro prestado.</Muted>
      ) : (
        <LoanRows>
          {loans.map((loan) => (
            <LoanRow
              action={
                <LoanForm
                  action="return"
                  bookId={loan.bookId}
                  variant="primary"
                />
              }
              book={{ ...loan, id: loan.bookId }}
              detail={`${loan.authors.join(', ')} · desde el ${since.format(loan.startsAt)}`}
              href={`/books/${loan.bookId}`}
              key={loan.bookId}
            />
          ))}
        </LoanRows>
      )}
      <Muted className="mt-3" size="hint">
        {history.length === 0 ? (
          'Aún no has devuelto ningún libro.'
        ) : (
          <>
            Has devuelto {pluralize(history.length, 'libro', 'libros')}.{' '}
            <TextButton
              aria-expanded={showHistory}
              onPress={() => setShowHistory(!showHistory)}
            >
              {showHistory ? 'Ocultar histórico' : 'Ver histórico'}
            </TextButton>
          </>
        )}
      </Muted>
      {showHistory && (
        <LoanRows>
          {history.map((loan) => (
            <LoanRow
              book={{ ...loan, id: loan.bookId }}
              detail={`${loan.authors.join(', ')} · del ${full.format(loan.startsAt)} al ${full.format(loan.finishedAt)}`}
              href={`/books/${loan.bookId}`}
              key={loan.id}
            />
          ))}
        </LoanRows>
      )}
    </Card>
  )
}
