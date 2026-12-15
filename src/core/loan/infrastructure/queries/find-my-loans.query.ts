import type { PrismaClient } from '@prisma/client'

import {
  MyLoanHistoryResponse,
  MyLoanResponse,
} from '@/core/loan/dto/responses/my-loans.response'

const book = { include: { cover: { select: { updatedAt: true } } } }

export class FindMyLoansQuery {
  constructor(private readonly prisma: PrismaClient) {}

  /** Open loans of this person, the oldest first. */
  async open(userId: string): Promise<MyLoanResponse[]> {
    const loans = await this.prisma.loan.findMany({
      include: { book },
      orderBy: { startsAt: 'asc' },
      where: { userId },
    })

    return loans.map((loan) => MyLoanResponse.fromType(loan))
  }

  /** Loans this person has returned, the latest first. */
  async history(userId: string): Promise<MyLoanHistoryResponse[]> {
    const loans = await this.prisma.loanRegistry.findMany({
      include: { book },
      orderBy: { finishedAt: 'desc' },
      where: { userId },
    })

    return loans.map((loan) => MyLoanHistoryResponse.fromType(loan))
  }
}
