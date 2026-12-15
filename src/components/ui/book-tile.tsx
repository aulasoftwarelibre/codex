'use client'

import { type ReactNode, ViewTransition } from 'react'
import { Link } from 'react-aria-components'

import { BookCover, MiniCover } from '@/components/ui/book-cover'
import { Icon } from '@/components/ui/icon'
import { Rating, Stars } from '@/components/ui/rating'
import { StatusLabel } from '@/components/ui/status-label'
import { Heading, Muted } from '@/components/ui/text'

interface TileBook {
  authors: readonly string[]
  id: string
  image?: string
  title: string
}

/** The books of a list, in columns that fit the width. */
export function BookGrid({
  children,
  label,
}: {
  children: ReactNode
  label: string
}) {
  return (
    <section aria-label={label} className="books">
      {children}
    </section>
  )
}

interface BookTileProperties {
  /** The button for what the person can do with the book. */
  action?: ReactNode
  book: TileBook
  /** Whose it is, for those who may know. Their initials go on the cover. */
  borrower?: { email?: string; name?: string | null }
  href: string
  /** Who has it and since when, when it is not the person looking. */
  note?: string
  onLoan?: boolean
  reviews: number
  score?: number
  status: { label: string; tone: 'ok' | 'out' }
}

export function BookTile({
  action,
  book,
  borrower,
  href,
  note,
  onLoan,
  reviews,
  score,
  status,
}: BookTileProperties) {
  return (
    <ViewTransition name={`book-${book.id}`}>
      <article aria-label={book.title} className="bk">
        <BookCover
          book={book}
          borrower={borrower}
          href={href}
          onLoan={onLoan}
        />
        <div className="bk-h">
          <Heading as="h3" size="h3-sm">
            {book.title}
          </Heading>
          <p>{book.authors.join(', ')}</p>
        </div>
        <div className="bk-s">
          <Rating average={score ?? 0} reviews={reviews} />
          <StatusLabel tone={status.tone}>{status.label}</StatusLabel>
        </div>
        <div className="bk-x">
          {action}
          {note && <span className="bk-o">{note}</span>}
        </div>
      </article>
    </ViewTransition>
  )
}

/** The loans of the person, at the top of a page. */
export function LoanStrip({
  children,
  summary,
  title,
}: {
  children: ReactNode
  summary: string
  title: string
}) {
  return (
    <section aria-label={title} className="loans">
      <div className="loans-h">
        <Heading as="h2" size="h2-sm">
          {title}
        </Heading>
        <Muted size="small">{summary}</Muted>
      </div>
      {children}
    </section>
  )
}

interface LoanTileProperties {
  action: ReactNode
  book: TileBook
  href: string
  since: string
}

export function LoanTile({ action, book, href, since }: LoanTileProperties) {
  return (
    <ViewTransition name={`loan-${book.id}`}>
      <div className="lt">
        <MiniCover book={book} className="h-13 w-9" />
        <div className="lt-t">
          <Link href={href}>{book.title}</Link>
          <p>{since}</p>
        </div>
        {action}
      </div>
    </ViewTransition>
  )
}

/** On phones, instead of the strip. */
export function LoansBar({
  books,
  href,
  summary,
}: {
  books: readonly TileBook[]
  href: string
  summary: string
}) {
  return (
    <Link className="loans-bar" href={href}>
      <span aria-hidden="true" className="stack">
        {books.map((book) => (
          <MiniCover book={book} key={book.id} />
        ))}
      </span>
      <span className="ml-2.5 flex-1">{summary}</span>
      <Icon name="next" />
    </Link>
  )
}

/** A list of loans inside a card, one per row. */
export function LoanRows({ children }: { children: ReactNode }) {
  return <ul className="lr-list">{children}</ul>
}

interface LoanRowProperties {
  /** What can be done with the loan, if anything. */
  action?: ReactNode
  book: TileBook
  /** Authors, dates. */
  detail: string
  href: string
}

export function LoanRow({ action, book, detail, href }: LoanRowProperties) {
  return (
    <li className="lr">
      <MiniCover book={book} className="h-14.5 w-10" />
      <div className="lr-t">
        <Link href={href}>{book.title}</Link>
        <p>{detail}</p>
      </div>
      {action}
    </li>
  )
}

interface ReviewRowProperties {
  /** Edit and delete, if the person may. */
  actions?: ReactNode
  /** The book it is about. */
  book: { id: string; title: string }
  /** Without it, the book is not linked. */
  href?: string
  score: number
  /** The review's own title. */
  title: string
}

/** A review inside a list, led by the book it is about. */
export function ReviewRow({
  actions,
  book,
  href,
  score,
  title,
}: ReviewRowProperties) {
  return (
    <li className="rr">
      <div className="rr-h">
        {href ? <Link href={href}>{book.title}</Link> : <b>{book.title}</b>}
        <Stars value={score} />
      </div>
      <p>{title}</p>
      {actions && <div className="rr-x">{actions}</div>}
    </li>
  )
}
