'use server'

import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'

import { auth } from '@/lib/auth/auth'
import { forwardAuthCookies } from '@/lib/auth/forward-cookies'

export async function signOutAction(): Promise<void> {
  try {
    const { headers: answer } = await auth.api.signOut({
      headers: await headers(),
      returnHeaders: true,
    })
    // Nothing of the person stays on the device, not even the expired session
    await forwardAuthCookies(answer)
  } catch (error) {
    console.error(`ERROR IN SIGN OUT: ${(error as Error).toString()}`)
    if ((error as Error).message) {
      return
    }

    throw error
  }
  // Otherwise the frame keeps showing who was signed in
  revalidatePath('/', 'layout')
  redirect('/')
}
