'use server'

import { unstable_cache as cache } from 'next/cache'

import type { HistoricalLoansResponse } from '@/core/loan/dto/responses/historical-loans.response'
import { me } from '@/core/user/infrastructure/actions/me'
import { container } from '@/lib/container'

export async function getHistoricalLoans(
  bookId: string,
): Promise<HistoricalLoansResponse[]> {
  if (!(await me())) {
    return []
  }

  const getCachedLoans = cache(
    async (id: string) => {
      try {
        return await container.getHistoricalLoans.with(id)
      } catch {
        return []
      }
    },
    ['historical-loans'],
    {
      tags: [`book-${bookId}`, 'books'],
    },
  )

  return getCachedLoans(bookId)
}
