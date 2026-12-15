import { redirect } from 'next/navigation'

import { signOutAction } from '@/app/(auth)/actions/sign-out-action'
import { MyLoans } from '@/app/settings/components/my-loans'
import { ProfileForm } from '@/app/settings/components/profile-form'
import { Heading, Muted } from '@/components/ui/text'
import { findMyLoanHistory } from '@/core/loan/infrastructure/actions/find-my-loan-history'
import { findMyLoans } from '@/core/loan/infrastructure/actions/find-my-loans'
import { me } from '@/core/user/infrastructure/actions/me'
import { gravatar } from '@/lib/utils/gravatar'

export default async function Page() {
  const user = await me()
  if (!user) {
    return redirect('/')
  }

  const [loans, history] = await Promise.all([
    findMyLoans(),
    findMyLoanHistory(),
  ])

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
        <div className="flex min-w-0 flex-[2_1_380px] flex-col gap-8 phone:order-first">
          <MyLoans history={history} loans={loans} />
        </div>
      </div>
    </>
  )
}
