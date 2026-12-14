'use server'

import { headers } from 'next/headers'
import { FindUserRequest } from '@/core/user/dto/requests/find-user.request'
import type { UserResponse } from '@/core/user/dto/responses/user.response'

import { auth } from '@/lib/auth/auth'
import { container } from '@/lib/container'

export async function me(): Promise<UserResponse | undefined> {
  const session = await auth.api.getSession({
    headers: await headers(),
  })
  const email = session?.user?.email as string

  if (!email) {
    return undefined
  }

  try {
    return await container.findUser.with(FindUserRequest.with({ email }))
  } catch {
    return undefined
  }
}
