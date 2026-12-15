'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { useDebouncedCallback } from 'use-debounce'
import { ManagementFrame } from '@/app/admin/components/management-frame'
import {
  LoanPanel,
  type LoanPanelData,
} from '@/app/admin/loans/components/loan-panel'
import { LoanForm } from '@/app/books/components/loan-form'
import { Avatar } from '@/components/ui/avatar'
import { MiniCover } from '@/components/ui/book-cover'
import { LinkButton } from '@/components/ui/button'
import { type Column, DataTable } from '@/components/ui/data-table'
import { Icon } from '@/components/ui/icon'
import { Pagination } from '@/components/ui/pagination'
import { SearchField } from '@/components/ui/search-field'
import { SegmentedFilter } from '@/components/ui/segmented'
import { PanelLayout } from '@/components/ui/side-panel'
import { StatusLabel } from '@/components/ui/status-label'
import { Muted } from '@/components/ui/text'
import { Who } from '@/components/ui/who'
import {
  MANAGEMENT_LOANS_PAGE_SIZE,
  type ManagementLoansRequest,
  type ManagementLoanTab,
} from '@/core/loan/dto/requests/management-loans.request'
import type {
  ManagementLoan,
  ManagementLoansResponse,
} from '@/core/loan/dto/responses/management-loans.response'
import { pluralize } from '@/lib/utils/pluralize'

const day = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'short',
  timeZone: 'Europe/Madrid',
  year: 'numeric',
})

const lasted = ({ days }: ManagementLoan) => pluralize(days, 'día', 'días')

/** From the limit it is a label; before it, plain text. */
const duration = (loan: ManagementLoan) =>
  loan.long ? (
    <StatusLabel dot={false} tone="out">
      {lasted(loan)}
    </StatusLabel>
  ) : (
    lasted(loan)
  )

const borrower = (loan: ManagementLoan) =>
  loan.user ? (
    <Who
      media={
        <Avatar
          email={loan.user.email}
          image={loan.user.image}
          name={loan.user.name}
          size="s"
        />
      }
      title={loan.user.name || loan.user.email}
    />
  ) : (
    <Muted as="span">Usuario eliminado</Muted>
  )

const bookCell = ({ book }: ManagementLoan) => (
  <Who
    details={[book.authors.join(', ')]}
    media={<MiniCover book={book} />}
    title={book.title}
    variant="book"
  />
)

const since = (loan: ManagementLoan) => (
  <span className="whitespace-nowrap">{day.format(loan.startsAt)}</span>
)

const giveBack = (loan: ManagementLoan) => (
  <LoanForm action="return" bookId={loan.book.id} variant="primary" />
)

const openColumns: Column<ManagementLoan>[] = [
  {
    cell: bookCell,
    header: 'Libro',
    id: 'book',
    isRowHeader: true,
    width: '38%',
  },
  { cell: borrower, header: 'Prestatario', id: 'borrower', width: '24%' },
  { cell: since, header: 'Desde', id: 'since', width: '14%' },
  { cell: duration, header: 'Duración', id: 'days', width: '12%' },
  {
    align: 'end',
    cell: giveBack,
    header: 'Acciones',
    id: 'actions',
    width: '12%',
  },
]

const pastColumns: Column<ManagementLoan>[] = [
  {
    cell: bookCell,
    header: 'Libro',
    id: 'book',
    isRowHeader: true,
    width: '34%',
  },
  { cell: borrower, header: 'Prestatario', id: 'borrower', width: '22%' },
  { cell: since, header: 'Desde', id: 'since', width: '15%' },
  {
    cell: (loan) => (
      <span className="whitespace-nowrap">
        {loan.finishedAt ? day.format(loan.finishedAt) : '—'}
      </span>
    ),
    header: 'Devuelto',
    id: 'finished',
    width: '15%',
  },
  { cell: duration, header: 'Duración', id: 'days', width: '14%' },
]

const card = (loan: ManagementLoan) => {
  const who = loan.user?.name || loan.user?.email || 'Usuario eliminado'
  const dates = loan.finishedAt
    ? `del ${day.format(loan.startsAt)} al ${day.format(loan.finishedAt)}`
    : `desde el ${day.format(loan.startsAt)}`

  return (
    <>
      <Who
        details={[`${who}, ${dates}`]}
        media={<MiniCover book={loan.book} />}
        title={loan.book.title}
        variant="book"
      />
      <div className="flex items-center justify-between gap-2">
        {loan.long ? (
          duration(loan)
        ) : (
          <Muted as="span" size="small">
            {lasted(loan)}
          </Muted>
        )}
        {!loan.finishedAt && giveBack(loan)}
      </div>
    </>
  )
}

const defaults: ManagementLoansRequest = { page: 1, query: '', tab: 'open' }

/** The address of this list with this request: only what is not the default. */
function addressOf(request: ManagementLoansRequest) {
  const params = new URLSearchParams()
  if (request.query) params.set('query', request.query)
  if (request.tab !== defaults.tab) params.set('tab', request.tab)
  if (request.page !== defaults.page) params.set('page', String(request.page))
  if (request.panel) params.set('panel', request.panel)
  if (request.panel && request.book) params.set('book', request.book)
  const text = params.toString()

  return text ? `/admin/loans?${text}` : '/admin/loans'
}

const empty = (request: ManagementLoansRequest) =>
  request.query
    ? 'Ningún préstamo coincide.'
    : request.tab === 'open'
      ? 'Ningún préstamo abierto.'
      : 'Ningún préstamo en el histórico.'

interface ManagementLoansProperties {
  data: ManagementLoansResponse
  /** Present while the panel to register a loan is open. */
  panel?: LoanPanelData
  request: ManagementLoansRequest
}

export function ManagementLoans({
  data,
  panel,
  request,
}: ManagementLoansProperties) {
  const router = useRouter()
  const [text, setText] = useState(request.query)
  const [shownQuery, setShownQuery] = useState(request.query)

  if (request.query !== shownQuery) {
    setShownQuery(request.query)
    setText(request.query)
  }

  const go = (patch: Partial<ManagementLoansRequest>) =>
    router.push(addressOf({ ...request, page: 1, ...patch }), {
      scroll: false,
    })

  const close = () =>
    router.push(addressOf({ ...request, book: undefined, panel: undefined }), {
      scroll: false,
    })

  const search = useDebouncedCallback(
    (query: string) =>
      query.trim() !== request.query && go({ query: query.trim() }),
    300,
  )

  const tabs: { count: number; id: ManagementLoanTab; label: string }[] = [
    { count: data.counts.open, id: 'open', label: 'Abiertos' },
    { count: data.counts.past, id: 'past', label: 'Histórico' },
  ]

  return (
    <ManagementFrame
      actions={
        <LinkButton href={addressOf({ ...request, panel: 'new' })}>
          <Icon name="plus" />
          Registrar préstamo
        </LinkButton>
      }
      current="/admin/loans"
      summary={`${pluralize(data.counts.open, 'préstamo abierto', 'préstamos abiertos')} y ${data.counts.past} en el histórico`}
    >
      <PanelLayout panel={<LoanPanel data={panel} onClose={close} />}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SegmentedFilter
            label="Vista"
            onChange={(tab) => go({ tab })}
            options={tabs}
            value={request.tab}
          />
          <SearchField
            className="max-w-70 min-w-50 flex-1"
            label="Buscar préstamos"
            onChange={(value) => {
              setText(value)
              search(value)
            }}
            onSubmit={(value) => {
              search.cancel()
              if (value.trim() !== request.query) go({ query: value.trim() })
            }}
            placeholder="Libro o prestatario"
            value={text}
          />
        </div>
        <DataTable
          card={card}
          columns={request.tab === 'open' ? openColumns : pastColumns}
          empty={empty(request)}
          label="Préstamos"
          minWidth={request.tab === 'open' ? 640 : 760}
          rows={data.loans}
        />
        <Pagination
          onChange={(page) => go({ page })}
          page={data.page}
          pageSize={MANAGEMENT_LOANS_PAGE_SIZE}
          total={data.total}
        />
        {request.tab === 'open' && (
          <Muted size="hint">
            Los préstamos no tienen fecha de devolución. La duración se resalta
            a partir de 90 días para que sea fácil reclamar el libro.
          </Muted>
        )}
      </PanelLayout>
    </ManagementFrame>
  )
}
