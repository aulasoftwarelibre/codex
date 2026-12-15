'use client'

import Link from 'next/link'
import type { ReactNode } from 'react'

import {
  RestoreBook,
  WithdrawBook,
  withdrawalReasons,
} from '@/app/admin/books/components/withdraw-book'
import { DeleteReview } from '@/app/books/[id]/components/delete-review'
import { LoanForm } from '@/app/books/components/loan-form'
import { Avatar } from '@/components/ui/avatar'
import { BookCover } from '@/components/ui/book-cover'
import { LinkButton } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { History, type HistoryEntry } from '@/components/ui/history'
import { averageScore, Rating, ScoreSpread } from '@/components/ui/rating'
import { Review } from '@/components/ui/review'
import { ShowMore } from '@/components/ui/show-more'
import { StatusLabel } from '@/components/ui/status-label'
import { Heading, Muted } from '@/components/ui/text'
import {
  type BookResponse,
  GENERIC_COVER,
} from '@/core/book/dto/responses/book.response'
import type { HistoricalLoansResponse } from '@/core/loan/dto/responses/historical-loans.response'
import type { ReviewResponse } from '@/core/review/dto/responses/review-response'
import type { ReviewStatsResponse } from '@/core/review/dto/responses/review-stats.response'
import type { UserResponse } from '@/core/user/dto/responses/user.response'
import { daysSince, longDate, shortDate } from '@/lib/utils/dates'
import { pluralize } from '@/lib/utils/pluralize'

const FIRST_REVIEWS = 3
const FIRST_PAST_LOANS = 3

interface BookSheetProperties {
  book: BookResponse
  /** Past loans, newest first. Empty for visitors. */
  history: readonly HistoricalLoansResponse[]
  now: Date
  /** Where a signed-in user writes a review, or a visitor is invited to sign in. */
  reviewForm?: ReactNode
  /** Newest first. */
  reviews: readonly ReviewResponse[]
  stats: readonly ReviewStatsResponse[]
  user?: UserResponse
}

function sinceWhen(startsAt: Date, now: Date) {
  const days = daysSince(startsAt, now)

  return days === 0
    ? `Desde hoy, ${longDate(startsAt)}.`
    : `Desde el ${longDate(startsAt)}, hace ${pluralize(days, 'día', 'días')}.`
}

function LoanStatus({
  book,
  now,
  user,
}: Omit<BookSheetProperties, 'history' | 'reviews' | 'stats'>) {
  const isAdmin = !!user?.roles.includes('ROLE_ADMIN')
  const isMember = !!user?.roles.includes('ROLE_MEMBER')

  if (book.withdrawal) {
    return (
      <Card className="flex w-full max-w-160 flex-col gap-1 px-5 py-4.5">
        <b>
          Dado de baja el {longDate(book.withdrawal.at)}. Motivo:{' '}
          {withdrawalReasons[book.withdrawal.reason]}.
        </b>
        {book.withdrawal.note && (
          <Muted size="small">{book.withdrawal.note}</Muted>
        )}
      </Card>
    )
  }

  if (!book.loan) {
    return isMember ? (
      <LoanForm action="loan" bookId={book.id} size="md" />
    ) : null
  }

  const borrower = book.loan.user
  const isMine = !!user && borrower?.id === user.id
  const title = isMine
    ? 'Lo tienes tú'
    : borrower
      ? `Lo tiene ${borrower.name}`
      : 'Está prestado'

  return (
    <Card className="flex w-full max-w-160 flex-wrap items-center gap-3.5 px-5 py-4.5">
      {borrower && <Avatar image={borrower.image} name={borrower.name} />}
      <div className="flex-[1_1_220px]">
        <b>{title}</b>
        <Muted size="small">
          {sinceWhen(book.loan.startsAt, now)} Los préstamos no tienen fecha de
          devolución.
        </Muted>
      </div>
      {isMine ? (
        <LoanForm action="return" bookId={book.id} size="md" />
      ) : isAdmin && borrower ? (
        <LoanForm
          action="return"
          bookId={book.id}
          label="Devolver en su nombre"
          size="md"
          variant="primary"
        />
      ) : null}
    </Card>
  )
}

function Reviews({
  bookId,
  reviewForm,
  reviews,
  stats,
  user,
  withdrawn,
}: Pick<BookSheetProperties, 'reviewForm' | 'reviews' | 'stats' | 'user'> & {
  bookId: string
  withdrawn: boolean
}) {
  const isAdmin = !!user?.roles.includes('ROLE_ADMIN')

  return (
    <section
      aria-labelledby="resenas-h"
      className="flex min-w-0 flex-[999_1_480px] flex-col gap-6"
      id="resenas"
    >
      <Heading as="h2" id="resenas-h">
        Reseñas
      </Heading>
      <div className="flex flex-wrap items-start gap-6">
        <ScoreSpread className="flex-[1_1_200px]" counts={stats} />
        {reviewForm && !withdrawn && (
          <div className="flex-[2_1_300px]">{reviewForm}</div>
        )}
      </div>
      {reviews.length === 0 ? (
        <Muted>Todavía no hay reseñas.</Muted>
      ) : (
        <ShowMore
          first={FIRST_REVIEWS}
          items={reviews}
          label={(hidden) =>
            hidden === 1
              ? 'Ver la reseña restante'
              : `Ver las ${hidden} reseñas restantes`
          }
        >
          {(shown) => (
            <div>
              {shown.map((review) => (
                <Review
                  actions={
                    isAdmin && review.user.id !== user?.id ? (
                      <DeleteReview bookId={bookId} id={review.id} />
                    ) : undefined
                  }
                  author={review.user}
                  date={longDate(review.createdAt)}
                  key={review.id}
                  score={review.score}
                  text={review.description}
                  title={review.title}
                />
              ))}
            </div>
          )}
        </ShowMore>
      )}
    </section>
  )
}

function LoanHistory({
  book,
  history,
}: Pick<BookSheetProperties, 'book' | 'history'>) {
  const open: HistoryEntry[] = book.loan?.user
    ? [
        {
          current: true,
          detail: `${shortDate(book.loan.startsAt)} → sigue prestado`,
          id: book.loan.id,
          title: book.loan.user.name,
        },
      ]
    : []
  const past: HistoryEntry[] = history.map((loan) => ({
    detail: `${shortDate(loan.startsAt)} → ${shortDate(loan.finishedAt)}`,
    id: loan.id,
    title: loan.user?.name ?? 'Usuario eliminado',
  }))
  const entries = [...open, ...past]

  return (
    <section
      aria-labelledby="historico-h"
      className="flex flex-[1_1_280px] flex-col gap-3"
    >
      <Heading as="h2" id="historico-h">
        Histórico de préstamos
      </Heading>
      {entries.length === 0 ? (
        <Muted>Nadie lo ha pedido prestado todavía.</Muted>
      ) : (
        <ShowMore
          first={open.length + FIRST_PAST_LOANS}
          items={entries}
          label={(_, total) => `Ver los ${total} préstamos`}
          variant="link"
        >
          {(shown) => <History entries={shown} />}
        </ShowMore>
      )}
    </section>
  )
}

export function BookSheet({
  book,
  history,
  now,
  reviewForm,
  reviews,
  stats,
  user,
}: BookSheetProperties) {
  const { average, total } = averageScore(stats)
  const isMine = !!user && book.loan?.user?.id === user.id
  const isAdmin = !!user?.roles.includes('ROLE_ADMIN')

  return (
    <main className="flex flex-col gap-8">
      <nav aria-label="Ruta">
        <Muted size="small">
          <Link href="/">Catálogo</Link> / {book.title}
        </Muted>
      </nav>
      <section
        aria-label="Libro"
        className="flex flex-wrap items-start gap-x-12 gap-y-8"
      >
        <BookCover
          book={{
            ...book,
            image: book.image === GENERIC_COVER ? undefined : book.image,
          }}
          className="mx-auto w-[min(280px,60%)] flex-none"
          onLoan={!!book.loan}
          sizes="280px"
        />
        <div className="flex min-w-0 flex-[999_1_380px] flex-col items-start gap-4.5">
          {book.withdrawal ? (
            <StatusLabel>De baja</StatusLabel>
          ) : book.loan ? (
            <StatusLabel tone="out">
              {isMine ? 'Lo tienes tú' : 'Prestado'}
            </StatusLabel>
          ) : (
            <StatusLabel tone="ok">Disponible</StatusLabel>
          )}
          <Heading as="h1" size="hero">
            {book.title}
          </Heading>
          <p className="text-20">{book.authors.join(', ')}</p>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
            <Rating
              average={average}
              reviews={total}
              reviewsHref="#resenas"
              size="lg"
            />
            {book.isbn && <Muted as="span">ISBN {book.isbn}</Muted>}
          </div>
          <LoanStatus book={book} now={now} user={user} />
          {isAdmin && (
            <div className="flex flex-wrap items-center gap-2">
              <Muted as="span" className="mr-1" size="small">
                Gestión
              </Muted>
              {book.withdrawal ? (
                <RestoreBook bookId={book.id} />
              ) : (
                <>
                  <LinkButton
                    href={`/admin/books?panel=${book.id}`}
                    size="sm"
                    variant="alt"
                  >
                    Editar
                  </LinkButton>
                  <WithdrawBook book={book} now={now} />
                </>
              )}
            </div>
          )}
        </div>
      </section>
      <div className="flex flex-wrap items-start gap-x-12 gap-y-10">
        <Reviews
          bookId={book.id}
          reviewForm={reviewForm}
          reviews={reviews}
          stats={stats}
          user={user}
          withdrawn={!!book.withdrawal}
        />
        {user && <LoanHistory book={book} history={history} />}
      </div>
    </main>
  )
}
