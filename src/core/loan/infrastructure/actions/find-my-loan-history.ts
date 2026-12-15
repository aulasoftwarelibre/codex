'use server'

import type { MyLoanHistoryResponse } from '@/core/loan/dto/responses/my-loans.response'
import { me } from '@/core/user/infrastructure/actions/me'
import { container } from '@/lib/container'

/** The loans the signed-in person has returned, whatever their roles. */
export async function findMyLoanHistory(): Promise<MyLoanHistoryResponse[]> {
  const user = await me()

  return user ? container.findMyLoans.history(user.id) : []
}
