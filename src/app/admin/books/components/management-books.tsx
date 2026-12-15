'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { useDebouncedCallback } from 'use-debounce'

import { ManagementFrame } from '@/app/admin/components/management-frame'
import { MiniCover } from '@/components/ui/book-cover'
import { LinkButton } from '@/components/ui/button'
import { type Column, DataTable } from '@/components/ui/data-table'
import { Icon } from '@/components/ui/icon'
import { Pagination } from '@/components/ui/pagination'
import { SearchField } from '@/components/ui/search-field'
import { SegmentedFilter } from '@/components/ui/segmented'
import { StatusLabel } from '@/components/ui/status-label'
import { Muted } from '@/components/ui/text'
import { Who } from '@/components/ui/who'
import {
  MANAGEMENT_BOOKS_PAGE_SIZE,
  type ManagementBookState,
  type ManagementBooksRequest,
} from '@/core/book/dto/requests/management-books.request'
import type { CatalogBook } from '@/core/book/dto/responses/catalog.response'
import type { ManagementBooksResponse } from '@/core/book/dto/responses/management-books.response'
import { pluralize } from '@/lib/utils/pluralize'

const oneDecimal = new Intl.NumberFormat('es-ES', {
  maximumFractionDigits: 1,
  minimumFractionDigits: 1,
})

const scoreOf = ({ reviews, score }: CatalogBook) =>
  score === undefined ? '—' : `${oneDecimal.format(score)} (${reviews})`

const status = (book: CatalogBook) => (
  <StatusLabel tone={book.loan ? 'out' : 'ok'}>
    {book.loan ? 'Prestado' : 'Disponible'}
  </StatusLabel>
)

const edit = (book: CatalogBook, className?: string) => (
  <LinkButton
    aria-label={`Editar ${book.title}`}
    className={className}
    href={`/books/${book.id}/edit`}
    size="sm"
    variant="alt"
  >
    Editar
  </LinkButton>
)

const bookCell = (book: CatalogBook) => (
  <Who
    details={[book.authors.join(', ')]}
    media={<MiniCover book={book} />}
    title={book.title}
    variant="book"
  />
)

const columns: Column<CatalogBook>[] = [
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
    cell: (book) => edit(book),
    header: 'Acciones',
    id: 'actions',
    width: '10%',
  },
]

const card = (book: CatalogBook) => (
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
    {edit(book, 'w-full')}
  </>
)

const defaults: ManagementBooksRequest = { page: 1, query: '', state: 'all' }

/** The address of this list with this request: only what is not the default. */
function addressOf(request: ManagementBooksRequest) {
  const params = new URLSearchParams()
  if (request.query) params.set('query', request.query)
  if (request.state !== defaults.state) params.set('state', request.state)
  if (request.page !== defaults.page) params.set('page', String(request.page))
  const text = params.toString()

  return text ? `/admin/books?${text}` : '/admin/books'
}

interface ManagementBooksProperties {
  data: ManagementBooksResponse
  request: ManagementBooksRequest
}

export function ManagementBooks({ data, request }: ManagementBooksProperties) {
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

  const search = useDebouncedCallback(
    (query: string) =>
      query.trim() !== request.query && go({ query: query.trim() }),
    300,
  )

  const states: { count: number; id: ManagementBookState; label: string }[] = [
    { count: data.counts.all, id: 'all', label: 'Todos' },
    { count: data.counts.free, id: 'free', label: 'Disponibles' },
    { count: data.counts.lent, id: 'lent', label: 'Prestados' },
  ]

  return (
    <ManagementFrame
      actions={
        <>
          <LinkButton href="/scan" variant="alt">
            <Icon name="scan" />
            Escanear ISBN
          </LinkButton>
          <LinkButton href="/books/new">
            <Icon name="plus" />
            Añadir libro
          </LinkButton>
        </>
      }
      current="/admin/books"
      summary={`${pluralize(data.library.books, 'libro', 'libros')}, ${pluralize(data.library.lent, 'prestado', 'prestados')}`}
    >
      <div className="flex min-w-0 flex-col gap-4">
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
          card={card}
          columns={columns}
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
      </div>
    </ManagementFrame>
  )
}
