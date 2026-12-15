'use server'

import type { MyLoanResponse } from '@/core/loan/dto/responses/my-loans.response'
import { me } from '@/core/user/infrastructure/actions/me'
import { container } from '@/lib/container'

/** The books the signed-in person has on loan, whatever their roles. */
export async function findMyLoans(): Promise<MyLoanResponse[]> {
  const user = await me()

  return user ? container.findMyLoans.open(user.id) : []
}
