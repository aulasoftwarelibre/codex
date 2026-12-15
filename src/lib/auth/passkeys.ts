import { useEffect, useState, useSyncExternalStore } from 'react'

import { authClient } from '@/lib/auth/auth-client'
import { defaultPasskeyName } from '@/lib/auth/passkey-name'

export function supportsPasskeys(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.PublicKeyCredential === 'function'
  )
}

const never = () => () => {}

const conditionalMediation = () => {
  const available = supportsPasskeys()
    ? window.PublicKeyCredential.isConditionalMediationAvailable?.()
    : undefined
  return available ?? Promise.resolve(false)
}

/** True where the browser can offer the passkeys from a form field. */
export function usePasskeyAutofill(): boolean {
  const [available, setAvailable] = useState(false)
  useEffect(() => {
    void conditionalMediation().then(setAvailable)
  }, [])
  return available
}

/** False on the server and on the first render, so both draw the same. */
export function usePasskeySupport(): boolean {
  return useSyncExternalStore(never, supportsPasskeys, () => false)
}

const ADD_ERRORS: Record<string, string> = {
  ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED:
    'Este dispositivo ya guarda una llave de acceso para tu cuenta.',
  SESSION_NOT_FRESH:
    'Para añadir una llave de acceso, cierra sesión y vuelve a entrar con el enlace por correo.',
}

/** Saves a passkey on this device, named after it. Returns what went wrong, if anything. */
export async function addPasskey(): Promise<string | undefined> {
  const { error } = await authClient.passkey.addPasskey({
    name: defaultPasskeyName(navigator.userAgent),
  })
  if (!error) return undefined

  return (
    ADD_ERRORS['code' in error ? error.code : ''] ??
    'No se ha podido añadir la llave de acceso. Vuelve a intentarlo.'
  )
}

/** Signs in with whichever passkey the person picks. Returns what went wrong, if anything. */
export async function signInWithPasskey(): Promise<string | undefined> {
  const first = await authClient.signIn.passkey()
  const aborted =
    first.error && 'code' in first.error
      ? first.error.code === 'ERROR_CEREMONY_ABORTED'
      : false
  // An email-field offer already fetching its options when pressed aborts this prompt
  const { error } = aborted ? await authClient.signIn.passkey() : first
  if (!error) return undefined

  return 'No se ha podido entrar con la llave de acceso. Vuelve a intentarlo o usa el enlace por correo.'
}

/**
 * Stays open until a passkey is picked from the email field. Returns whether
 * one was; an offer that is dismissed or replaced is not an error to show.
 */
export async function signInWithPasskeyAutofill(): Promise<boolean> {
  const { error } = await authClient.signIn.passkey({ autoFill: true })
  return !error
}
