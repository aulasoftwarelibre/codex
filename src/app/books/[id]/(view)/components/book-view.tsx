import { buttonVariants } from '@heroui/styles'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import Link from 'next/link'

import { BookViewBreadcrumbs } from '@/app/books/[id]/(view)/components/book-view-breadcrumbs'
import { BookCard } from '@/app/books/components/book-card'
import type { BookResponse } from '@/core/book/dto/responses/book.response'
import type { UserResponse } from '@/core/user/dto/responses/user.response'

interface BookPageProperties {
  book: BookResponse
  user?: UserResponse
}

export function BookView(properties: BookPageProperties) {
  const { book, user } = properties
  return (
    <main className="flex flex-col gap-4 px-4 md:px-0">
      <BookViewBreadcrumbs title={book.title} />
      <div className="flex flex-col gap-4 md:flex-row">
        <BookCard book={book} key={book.id} me={user} />
        <div className="flex flex-col gap-4">
          <h1
            aria-label="Título"
            className="text-4xl font-bold text-foreground"
          >
            {book.title}
          </h1>
          <section aria-label="Autores" className="line-clamp-1 text-xl">
            {book.authors.join(', ')}
          </section>
          <div className="grow">
            {user?.roles.includes('ROLE_ADMIN') ? (
              <Link
                className={buttonVariants({
                  variant: 'ghost',
                })}
                href={`/admin/books?panel=${book.id}`}
              >
                Editar
              </Link>
            ) : null}
          </div>
          <LoanBy book={book} />
        </div>
      </div>
    </main>
  )
}

function LoanBy({ book }: { book: BookResponse }) {
  if (!book.loan) {
    return <div>Este libro se encuentra disponible.</div>
  }

  return (
    <div>
      Este libro se encuentra prestado
      {book.loan.user ? ` a ${book.loan.user.name}` : ''} desde el{' '}
      {longDate(book.loan.startsAt)}.
    </div>
  )
}

function longDate(date: string | Date) {
  return format(new Date(date), "d 'de' MMMM 'de' yyyy", {
    locale: es,
  })
}
