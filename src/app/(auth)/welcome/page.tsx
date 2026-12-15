import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'

import { AppCodeOffer } from '@/app/(auth)/components/app-code-offer'
import { PasskeyInvitation } from '@/app/(auth)/components/passkey-invitation'
import { isAdminEmail } from '@/lib/auth/admin-emails'
import { auth } from '@/lib/auth/auth'

export const metadata: Metadata = {
  description: 'Biblioteca del Aula de Software Libre',
  title: 'Has entrado | Codex',
}

interface PageProperties {
  searchParams: Promise<{ app?: string }>
}

/**
 * Where an email sign-in lands, the emailed link or the installed app's code
 * (`?app`): the invitation to create a passkey, then the catalog. An iPhone
 * or iPad also gets the code for its installed app.
 */
export default async function Page({ searchParams }: PageProperties) {
  const request = await headers()
  const session = await auth.api.getSession({ headers: request })

  if (!session) return redirect('/signin')

  const eligible = !isAdminEmail(session.user.email)
  const { app } = await searchParams
  if (app !== undefined)
    return <PasskeyInvitation eligible={eligible} then="/" />

  // An iPad says it is a Mac: the page itself tells them apart
  if (!/iPhone|iPad|iPod|Macintosh/.test(request.get('user-agent') ?? '')) {
    return <PasskeyInvitation eligible={eligible} then="/" />
  }

  return (
    <>
      <AppCodeOffer />
      <PasskeyInvitation eligible={eligible} />
    </>
  )
}
