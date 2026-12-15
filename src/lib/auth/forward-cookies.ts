import 'server-only'

import { parseSetCookieHeader, toCookieOptions } from 'better-auth/cookies'
import { cookies } from 'next/headers'

/** Server actions call the auth API directly: its cookies reach the browser only through here. */
export async function forwardAuthCookies(answer: Headers): Promise<void> {
  const store = await cookies()

  for (const [name, cookie] of parseSetCookieHeader(
    answer.get('set-cookie') ?? '',
  )) {
    store.set(name, cookie.value, toCookieOptions(cookie))
  }
}
