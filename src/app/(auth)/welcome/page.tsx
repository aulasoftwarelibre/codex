import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'

import { AppCodeOffer } from '@/app/(auth)/components/app-code-offer'
import { auth } from '@/lib/auth/auth'

export const metadata: Metadata = {
  description: 'Biblioteca del Aula de Software Libre',
  title: 'Has entrado | Codex',
}

/** Where the emailed link lands. Only an iPhone or iPad stays here. */
export default async function Page() {
  const request = await headers()
  const session = await auth.api.getSession({ headers: request })

  if (!session) return redirect('/signin')

  // An iPad says it is a Mac: the page itself tells them apart
  if (!/iPhone|iPad|iPod|Macintosh/.test(request.get('user-agent') ?? '')) {
    return redirect('/')
  }

  return <AppCodeOffer />
}
