'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { useDebouncedCallback } from 'use-debounce'

import { BookForm } from '@/app/admin/books/components/book-form'
import {
  RestoreBook,
  WithdrawBook,
} from '@/app/admin/books/components/withdraw-book'
import { ManagementFrame } from '@/app/admin/components/management-frame'
import { MiniCover } from '@/components/ui/book-cover'
import { LinkButton } from '@/components/ui/button'
import { type Column, DataTable } from '@/components/ui/data-table'
import { Icon } from '@/components/ui/icon'
import { Pagination } from '@/components/ui/pagination'
import { SearchField } from '@/components/ui/search-field'
import { SegmentedFilter } from '@/components/ui/segmented'
import { PanelLayout, SidePanel } from '@/components/ui/side-panel'
import { StatusLabel } from '@/components/ui/status-label'
import { Muted } from '@/components/ui/text'
import { Who } from '@/components/ui/who'
import {
  MANAGEMENT_BOOKS_PAGE_SIZE,
  type ManagementBookState,
  type ManagementBooksRequest,
} from '@/core/book/dto/requests/management-books.request'
import type { BookResponse } from '@/core/book/dto/responses/book.response'
import type { CatalogBook } from '@/core/book/dto/responses/catalog.response'
import type { ManagementBooksResponse } from '@/core/book/dto/responses/management-books.response'
import { pluralize } from '@/lib/utils/pluralize'

const oneDecimal = new Intl.NumberFormat('es-ES', {
  maximumFractionDigits: 1,
  minimumFractionDigits: 1,
})

const scoreOf = ({ reviews, score }: CatalogBook) =>
  score === undefined ? '—' : `${oneDecimal.format(score)} (${reviews})`

const status = (book: CatalogBook) =>
  book.withdrawal ? (
    <StatusLabel>De baja</StatusLabel>
  ) : (
    <StatusLabel tone={book.loan ? 'out' : 'ok'}>
      {book.loan ? 'Prestado' : 'Disponible'}
    </StatusLabel>
  )

type EditHref = (book: CatalogBook) => string

const actions = (book: CatalogBook, href: EditHref, isCard = false) =>
  book.withdrawal ? (
    <RestoreBook bookId={book.id} />
  ) : (
    <>
      <LinkButton
        aria-label={`Editar ${book.title}`}
        className={isCard ? 'flex-1' : undefined}
        href={href(book)}
        size="sm"
        variant="alt"
      >
        Editar
      </LinkButton>
      <WithdrawBook book={book} className={isCard ? 'flex-1' : undefined} />
    </>
  )

const bookCell = (book: CatalogBook) => (
  <Who
    details={[book.authors.join(', ')]}
    media={<MiniCover book={book} />}
    title={book.title}
    variant="book"
  />
)

const columns = (href: EditHref): Column<CatalogBook>[] => [
  {
    cell: bookCell,
    header: 'Libro',
    id: 'book',
    isRowHeader: true,
    width: '36%',
  },
  {
    cell: (book) => (
      <span className="whitespace-nowrap tabular-nums">
        {book.isbn ?? 'Sin ISBN'}
      </span>
    ),
    header: 'ISBN',
    id: 'isbn',
    width: '17%',
  },
  { cell: status, header: 'Estado', id: 'status', width: '12%' },
  {
    cell: (book) => book.loan?.user?.name ?? '—',
    header: 'Prestatario',
    id: 'borrower',
    width: '15%',
  },
  {
    cell: (book) => <span className="whitespace-nowrap">{scoreOf(book)}</span>,
    header: 'Valoración',
    id: 'score',
    width: '10%',
  },
  {
    align: 'end',
    cell: (book) => (
      <div className="flex flex-nowrap justify-end gap-1.5">
        {actions(book, href)}
      </div>
    ),
    header: 'Acciones',
    id: 'actions',
    width: '13%',
  },
]

const card = (href: EditHref) => (book: CatalogBook) => (
  <>
    <Who
      details={[book.authors.join(', '), book.isbn ?? 'Sin ISBN']}
      media={<MiniCover book={book} />}
      title={book.title}
      variant="book"
    />
    <div className="flex flex-wrap items-center gap-2">
      {status(book)}
      {book.loan?.user && (
        <Muted as="span" size="small">
          Lo tiene {book.loan.user.name}
        </Muted>
      )}
    </div>
    <div className="flex flex-nowrap gap-2">{actions(book, href, true)}</div>
  </>
)

function PanelWithdrawal({
  book,
  onDone,
}: {
  book: BookResponse
  onDone: () => void
}) {
  return (
    <div className="mt-4 flex flex-col items-start gap-2 border-line border-t pt-4">
      <b>{book.withdrawal ? 'De baja' : 'Dar de baja'}</b>
      <Muted size="hint">
        Sale del catálogo, conserva préstamos y reseñas, y se puede restaurar.
        Si está prestado, antes se registra la devolución.
      </Muted>
      {book.withdrawal ? (
        <RestoreBook bookId={book.id} />
      ) : (
        <WithdrawBook
          book={book}
          label="Dar de baja este libro"
          onWithdrawn={onDone}
        />
      )}
    </div>
  )
}

const defaults: ManagementBooksRequest = { page: 1, query: '', state: 'all' }

/** The address of this list with this request: only what is not the default. */
function addressOf(request: ManagementBooksRequest) {
  const params = new URLSearchParams()
  if (request.query) params.set('query', request.query)
  if (request.state !== defaults.state) params.set('state', request.state)
  if (request.page !== defaults.page) params.set('page', String(request.page))
  if (request.panel) params.set('panel', request.panel)
  const text = params.toString()

  return text ? `/admin/books?${text}` : '/admin/books'
}

/** The panel open: a new book, or the one being edited. */
export type ManagementBooksPanel = 'new' | BookResponse

interface ManagementBooksProperties {
  data: ManagementBooksResponse
  panel?: ManagementBooksPanel
  request: ManagementBooksRequest
}

export function ManagementBooks({
  data,
  panel,
  request,
}: ManagementBooksProperties) {
  const router = useRouter()
  const [text, setText] = useState(request.query)
  const [shownQuery, setShownQuery] = useState(request.query)

  if (request.query !== shownQuery) {
    setShownQuery(request.query)
    setText(request.query)
  }

  const go = (patch: Partial<ManagementBooksRequest>) =>
    router.push(addressOf({ ...request, page: 1, ...patch }), {
      scroll: false,
    })

  const editHref = (book: CatalogBook) =>
    addressOf({ ...request, panel: book.id })
  const close = () =>
    router.push(addressOf({ ...request, panel: undefined }), { scroll: false })
  const editing = panel === 'new' ? undefined : panel

  const search = useDebouncedCallback(
    (query: string) =>
      query.trim() !== request.query && go({ query: query.trim() }),
    300,
  )

  const states: { count: number; id: ManagementBookState; label: string }[] = [
    { count: data.counts.all, id: 'all', label: 'Todos' },
    { count: data.counts.free, id: 'free', label: 'Disponibles' },
    { count: data.counts.lent, id: 'lent', label: 'Prestados' },
    { count: data.counts.withdrawn, id: 'withdrawn', label: 'De baja' },
  ]

  return (
    <ManagementFrame
      actions={
        <>
          <LinkButton href="/scan" variant="alt">
            <Icon name="scan" />
            Escanear ISBN
          </LinkButton>
          <LinkButton href={addressOf({ ...request, panel: 'new' })}>
            <Icon name="plus" />
            Añadir libro
          </LinkButton>
        </>
      }
      current="/admin/books"
      summary={`${pluralize(data.library.books, 'libro', 'libros')}, ${pluralize(data.library.lent, 'prestado', 'prestados')} y ${pluralize(data.library.withdrawn, 'dado de baja', 'dados de baja')}`}
    >
      <PanelLayout
        panel={
          <SidePanel
            isOpen={!!panel}
            key={editing?.id ?? 'new'}
            onClose={close}
            title={editing ? 'Editar libro' : 'Añadir libro'}
          >
            <BookForm book={editing} onCancel={close} onSaved={close} />
            {editing && <PanelWithdrawal book={editing} onDone={close} />}
          </SidePanel>
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SegmentedFilter
            label="Estado"
            onChange={(state) => go({ state })}
            options={states}
            value={request.state}
          />
          <SearchField
            className="max-w-70 min-w-50 flex-1"
            label="Buscar libros"
            onChange={(value) => {
              setText(value)
              search(value)
            }}
            onSubmit={(value) => {
              search.cancel()
              if (value.trim() !== request.query) go({ query: value.trim() })
            }}
            placeholder="Título, autor o ISBN"
            value={text}
          />
        </div>
        <DataTable
          card={card(editHref)}
          columns={columns(editHref)}
          empty="Ningún libro coincide."
          label="Libros"
          minWidth={920}
          rows={data.books}
        />
        <Pagination
          onChange={(page) => go({ page })}
          page={data.page}
          pageSize={MANAGEMENT_BOOKS_PAGE_SIZE}
          total={data.total}
        />
      </PanelLayout>
    </ManagementFrame>
  )
}
