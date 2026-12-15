import { redirect } from 'next/navigation'

import { signOutAction } from '@/app/(auth)/actions/sign-out-action'
import { ProfileForm } from '@/app/settings/components/profile-form'
import { Heading, Muted } from '@/components/ui/text'
import { me } from '@/core/user/infrastructure/actions/me'
import { gravatar } from '@/lib/utils/gravatar'

export default async function Page() {
  const user = await me()
  if (!user) {
    return redirect('/')
  }

  return (
    <>
      <div>
        <Heading as="h1">Mi perfil</Heading>
        <Muted className="mt-2">Tus datos y tus preferencias.</Muted>
      </div>
      <div className="flex flex-wrap items-start gap-8">
        <ProfileForm
          signOut={signOutAction}
          user={{ ...user, image: user.image || gravatar(user.email) }}
        />
      </div>
    </>
  )
}
