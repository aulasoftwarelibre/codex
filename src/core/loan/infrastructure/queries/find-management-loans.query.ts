import type { Prisma, PrismaClient } from '@prisma/client'

import {
  LONG_LOAN_DAYS,
  MANAGEMENT_LOANS_PAGE_SIZE,
  type ManagementLoansRequest,
} from '@/core/loan/dto/requests/management-loans.request'
import type {
  ManagementLoan,
  ManagementLoansResponse,
} from '@/core/loan/dto/responses/management-loans.response'
import { calendarDays } from '@/lib/utils/calendar-days'
import { gravatar } from '@/lib/utils/gravatar'

const include = {
  book: { include: { cover: { select: { updatedAt: true } } } },
  user: true,
} satisfies Prisma.LoanInclude

type Open = Prisma.LoanGetPayload<{ include: typeof include }>
// Without a borrower once their account is deleted
type Past = Prisma.LoanRegistryGetPayload<{ include: typeof include }>
type Row = Open | Past

const bookOf = ({ book }: Row): ManagementLoan['book'] => ({
  authors: book.authors,
  id: book.id,
  ...(book.cover
    ? {
        image: `/api/books/${book.id}/cover?v=${book.cover.updatedAt.getTime()}`,
      }
    : {}),
  title: book.title,
})

const userOf = ({ user }: Row): ManagementLoan['user'] =>
  user
    ? {
        email: user.email ?? '',
        id: user.id,
        image: user.image || gravatar(user.email),
        name: user.name || user.email || '',
      }
    : undefined

/** Every loan of the library for the admins: open ones, longest first, and past ones. */
export class FindManagementLoansQuery {
  constructor(private readonly prisma: PrismaClient) {}

  async with(
    request: ManagementLoansRequest,
  ): Promise<ManagementLoansResponse> {
    const [open, past] = await Promise.all([
      this.prisma.loan.count(),
      this.prisma.loanRegistry.count(),
    ])
    const search = this.search(request.query)
    const total =
      request.tab === 'open'
        ? await this.prisma.loan.count({ where: search })
        : await this.prisma.loanRegistry.count({ where: search })

    const pages = Math.max(1, Math.ceil(total / MANAGEMENT_LOANS_PAGE_SIZE))
    const page = Math.min(request.page, pages)
    const paging = {
      skip: (page - 1) * MANAGEMENT_LOANS_PAGE_SIZE,
      take: MANAGEMENT_LOANS_PAGE_SIZE,
    }

    return {
      counts: { open, past },
      loans:
        request.tab === 'open'
          ? await this.open(search, paging)
          : await this.past(search, paging),
      page,
      total,
    }
  }

  private search(query: string) {
    if (!query) return {}
    const contains = { contains: query, mode: 'insensitive' } as const

    return {
      OR: [
        { book: { title: contains } },
        { user: { name: contains } },
        { user: { email: contains } },
      ],
    } satisfies Prisma.LoanWhereInput
  }

  private async open(
    where: Prisma.LoanWhereInput,
    paging: { skip: number; take: number },
  ): Promise<ManagementLoan[]> {
    const now = new Date()
    const loans = await this.prisma.loan.findMany({
      ...paging,
      include,
      orderBy: [{ startsAt: 'asc' }, { id: 'asc' }],
      where,
    })

    return loans.map((loan) => {
      const days = calendarDays(loan.startsAt, now)

      return {
        book: bookOf(loan),
        days,
        id: loan.id,
        long: days >= LONG_LOAN_DAYS,
        startsAt: loan.startsAt,
        user: userOf(loan),
      }
    })
  }

  private async past(
    where: Prisma.LoanRegistryWhereInput,
    paging: { skip: number; take: number },
  ): Promise<ManagementLoan[]> {
    const loans = await this.prisma.loanRegistry.findMany({
      ...paging,
      include,
      orderBy: [{ finishedAt: 'desc' }, { id: 'asc' }],
      where,
    })

    return loans.map((loan: Past) => ({
      book: bookOf(loan),
      days: calendarDays(loan.startsAt, loan.finishedAt),
      finishedAt: loan.finishedAt,
      id: loan.id,
      long: false,
      startsAt: loan.startsAt,
      user: userOf(loan),
    }))
  }
}
