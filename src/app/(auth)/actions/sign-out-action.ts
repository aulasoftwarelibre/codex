'use server'

import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'

import { auth } from '@/lib/auth/auth'

export async function signOutAction(): Promise<void> {
  try {
    await auth.api.signOut({
      headers: await headers(),
    })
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
