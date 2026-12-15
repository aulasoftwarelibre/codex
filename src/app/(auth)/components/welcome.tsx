'use client'

import { useEffect, useState } from 'react'

import { AppCodeOffer } from '@/app/(auth)/components/app-code-offer'
import { PasskeyInvitation } from '@/app/(auth)/components/passkey-invitation'
import { isIos } from '@/lib/pwa/platform'

/** After an Apple device's email sign-in: only an iPhone or iPad also gets the app code. */
export function Welcome({ eligible }: { eligible: boolean }) {
  const [onIos, setOnIos] = useState<boolean>()

  useEffect(() => setOnIos(isIos()), [])

  if (onIos === undefined) return null
  if (!onIos) return <PasskeyInvitation eligible={eligible} then="/" />

  return (
    <>
      <AppCodeOffer />
      <PasskeyInvitation eligible={eligible} />
    </>
  )
}
