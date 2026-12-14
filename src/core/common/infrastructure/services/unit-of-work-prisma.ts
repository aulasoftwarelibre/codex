import type { PrismaClient } from '@prisma/client'

import { BooksPrisma } from '@/core/book/infrastructure/services/books-prisma.repository'
import type {
  Repositories,
  UnitOfWork,
} from '@/core/common/domain/services/unit-of-work'
import { LoansPrisma } from '@/core/loan/infrastructure/services/loans-prisma.repository'

export class UnitOfWorkPrisma implements UnitOfWork {
  constructor(private readonly prisma: PrismaClient) {}

  async run<T>(work: (repositories: Repositories) => Promise<T>): Promise<T> {
    return this.prisma.$transaction((transaction) =>
      work({
        books: new BooksPrisma(transaction),
        loans: new LoansPrisma(transaction),
      }),
    )
  }
}
