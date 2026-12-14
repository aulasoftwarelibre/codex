'use client'

import { ArrowRightStartOnRectangleIcon } from '@heroicons/react/24/outline'
import { Button } from '@heroui/react'

import { signOutAction } from '@/app/(auth)/actions/sign-out-action'

export function SignOutForm() {
  return (
    <form action={signOutAction} className="flex flex-col gap-2">
      <Button
        className="w-full rounded-none"
        size="lg"
        type="submit"
        variant="primary"
      >
        <ArrowRightStartOnRectangleIcon height={24} width={24} />
        <span className="font-bold">Pulsa para salir</span>
      </Button>
    </form>
  )
}
