'use client'

import { useRouter } from 'next/navigation'

import { LoanForm } from '@/app/books/components/loan-form'
import {
  BookGrid,
  BookTile,
  LoanStrip,
  LoansBar,
  LoanTile,
} from '@/components/ui/book-tile'
import { Button, LinkButton } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { SelectField } from '@/components/ui/fields'
import { FilterList, Filters } from '@/components/ui/segmented'
import { Heading, Muted } from '@/components/ui/text'
import {
  CATALOG_PAGE_SIZE,
  type CatalogRequest,
  type CatalogScore,
  type CatalogSort,
  type CatalogState,
  parseCatalogRequest,
} from '@/core/book/dto/requests/catalog.request'
import type {
  CatalogBook,
  CatalogResponse,
} from '@/core/book/dto/responses/catalog.response'
import type { UserResponse } from '@/core/user/dto/responses/user.response'
import { pluralize } from '@/lib/utils/pluralize'

const day = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'short',
  timeZone: 'Europe/Madrid',
})

const sorts: { id: CatalogSort; label: string }[] = [
  { id: 'title', label: 'Título (A–Z)' },
  { id: 'author', label: 'Autor (A–Z)' },
  { id: 'score', label: 'Mejor valorados' },
  { id: 'reviews', label: 'Más reseñados' },
]

const defaults = parseCatalogRequest({})

const isFiltered = (request: CatalogRequest) =>
  request.query !== defaults.query ||
  request.state !== defaults.state ||
  request.score !== defaults.score

/** The address of the catalog with this request: only what is not the default. */
function addressOf(request: CatalogRequest) {
  const params = new URLSearchParams()
  if (request.query) params.set('query', request.query)
  if (request.state !== defaults.state) params.set('state', request.state)
  if (request.score !== defaults.score) params.set('score', request.score)
  if (request.sort !== defaults.sort) params.set('sort', request.sort)
  if (request.shown !== defaults.shown)
    params.set('shown', String(request.shown))
  const text = params.toString()

  return text ? `/books?${text}` : '/books'
}

interface CatalogProperties {
  catalog: CatalogResponse
  request: CatalogRequest
  user?: UserResponse
}

function statusOf(book: CatalogBook, userId?: string) {
  if (!book.loan) return { label: 'Disponible', tone: 'ok' } as const
  const isMine = !!userId && book.loan.user?.id === userId

  return { label: isMine ? 'Lo tienes tú' : 'Prestado', tone: 'out' } as const
}

function noteOf(book: CatalogBook, userId?: string) {
  const loan = book.loan
  if (!loan || (!!userId && loan.user?.id === userId)) return undefined
  const since = `desde el ${day.format(loan.startsAt)}`

  return loan.user
    ? `Lo tiene ${loan.user.name.split(' ')[0] || loan.user.name} ${since}`
    : `Prestado ${since}`
}

export function Catalog({ catalog, request, user }: CatalogProperties) {
  const router = useRouter()
  const isMember = !!user?.roles.includes('ROLE_MEMBER')
  const isAdmin = !!user?.roles.includes('ROLE_ADMIN')
  const showMine = !!user && (isMember || catalog.mine.length > 0)

  const go = (patch: Partial<CatalogRequest>) =>
    router.push(addressOf({ ...request, shown: defaults.shown, ...patch }), {
      scroll: false,
    })

  const mineSummary =
    catalog.mine.length === 0
      ? 'No tienes libros prestados'
      : `Tienes ${pluralize(catalog.mine.length, 'libro prestado', 'libros prestados')}`

  const states: { count: number; id: CatalogState; label: string }[] = [
    { count: catalog.counts.state.all, id: 'all', label: 'Todos' },
    { count: catalog.counts.state.free, id: 'free', label: 'Disponibles' },
    { count: catalog.counts.state.lent, id: 'lent', label: 'Prestados' },
    ...(showMine
      ? [
          {
            count: catalog.counts.state.mine,
            id: 'mine' as const,
            label: 'Los tengo yo',
          },
        ]
      : []),
  ]
  const scores: { count: number; id: CatalogScore; label: string }[] = [
    { count: catalog.counts.score.any, id: 'any', label: 'Cualquiera' },
    { count: catalog.counts.score['4'], id: '4', label: '4 o más' },
    { count: catalog.counts.score['4.5'], id: '4.5', label: '4,5 o más' },
  ]

  return (
    <>
      {showMine && (
        <>
          <LoanStrip
            summary={
              catalog.mine.length === 0
                ? 'Ahora mismo no tienes ningún libro.'
                : `${pluralize(catalog.mine.length, 'libro', 'libros')}. Sin fecha de devolución.`
            }
            title="Tus préstamos"
          >
            {catalog.mine.map((book) => (
              <LoanTile
                action={<LoanForm action="return" bookId={book.id} />}
                book={book}
                href={`/books/${book.id}`}
                key={book.id}
                since={`Lo tienes desde el ${day.format(book.loan?.startsAt)}`}
              />
            ))}
          </LoanStrip>
          <LoansBar
            books={catalog.mine}
            href="/settings/profile"
            summary={mineSummary}
          />
        </>
      )}
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <Heading as="h1">Catálogo</Heading>
          <Muted aria-live="polite" className="mt-1.5">
            {pluralize(catalog.total, 'libro', 'libros')},{' '}
            {pluralize(catalog.available, 'disponible', 'disponibles')}
          </Muted>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Muted aria-hidden as="span" className="phone:hidden" size="small">
              Ordenar por
            </Muted>
            <SelectField
              className="w-42.5"
              hideLabel
              label="Ordenar por"
              onSelectionChange={(key) => go({ sort: key as CatalogSort })}
              options={sorts}
              selectedKey={request.sort}
            />
          </div>
          {isAdmin && (
            <LinkButton className="phone:hidden" href="/admin/books?panel=new">
              Añadir libro
            </LinkButton>
          )}
        </div>
      </div>
      <div className="flex flex-wrap items-start gap-x-10 gap-y-5">
        <Filters>
          <FilterList
            label="Estado"
            onChange={(state) => go({ state })}
            options={states}
            value={request.state}
          />
          <FilterList
            label="Valoración"
            onChange={(score) => go({ score })}
            options={scores.map((option) => ({
              ...option,
              ...(option.id === 'any' ? {} : { icon: 'star' as const }),
            }))}
            value={request.score}
          />
        </Filters>
        <main className="flex min-w-0 flex-[999_1_560px] flex-col gap-6">
          <BookGrid label="Libros">
            {catalog.books.map((book) => (
              <BookTile
                action={
                  user && book.loan?.user?.id === user.id ? (
                    <LoanForm action="return" bookId={book.id} fullWidth />
                  ) : !book.loan && isMember ? (
                    <LoanForm action="loan" bookId={book.id} fullWidth />
                  ) : undefined
                }
                book={book}
                borrower={
                  book.loan?.user && book.loan.user.id !== user?.id
                    ? book.loan.user
                    : undefined
                }
                href={`/books/${book.id}`}
                key={book.id}
                note={noteOf(book, user?.id)}
                onLoan={!!book.loan}
                reviews={book.reviews}
                score={book.score}
                status={statusOf(book, user?.id)}
              />
            ))}
          </BookGrid>
          {catalog.total === 0 && !isFiltered(request) && (
            <Card className="p-10 text-center">
              <Muted>Todavía no hay libros en el catálogo.</Muted>
            </Card>
          )}
          {catalog.total === 0 && isFiltered(request) && (
            <Card className="p-10 text-center">
              <Heading as="p">Ningún libro coincide</Heading>
              <Muted className="mt-1.5 mb-4">
                Prueba con otro título o quita algún filtro.
              </Muted>
              <Button
                onPress={() =>
                  router.push(addressOf({ ...defaults, sort: request.sort }), {
                    scroll: false,
                  })
                }
                variant="alt"
              >
                Quitar filtros
              </Button>
            </Card>
          )}
          {catalog.total > catalog.books.length && (
            <div className="flex flex-col items-center gap-2 pt-2">
              <Button
                onPress={() => go({ shown: request.shown + CATALOG_PAGE_SIZE })}
                variant="alt"
              >
                Mostrar más libros
              </Button>
              <Muted size="small">
                Viendo {catalog.books.length} de {catalog.total}
              </Muted>
            </div>
          )}
        </main>
      </div>
    </>
  )
}
