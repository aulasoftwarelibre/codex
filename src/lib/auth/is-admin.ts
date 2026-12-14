import 'server-only'

import { me } from '@/core/user/infrastructure/actions/me'

export async function isAdmin(): Promise<boolean> {
  const user = await me()

  return user?.roles.includes('ROLE_ADMIN') ?? false
}
