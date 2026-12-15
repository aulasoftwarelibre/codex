import { redirect } from 'next/navigation'

import { signOutAction } from '@/app/(auth)/actions/sign-out-action'
import { MyLoans } from '@/app/settings/components/my-loans'
import { MyPasskeys } from '@/app/settings/components/my-passkeys'
import { MyReviews } from '@/app/settings/components/my-reviews'
import { ProfileForm } from '@/app/settings/components/profile-form'
import { Heading, Muted } from '@/components/ui/text'
import { findMyLoanHistory } from '@/core/loan/infrastructure/actions/find-my-loan-history'
import { findMyLoans } from '@/core/loan/infrastructure/actions/find-my-loans'
import { findMyReviews } from '@/core/review/infrastructure/actions/find-my-reviews'
import { deleteMyAccount } from '@/core/user/infrastructure/actions/delete-my-account'
import { me } from '@/core/user/infrastructure/actions/me'
import { isAdminEmail } from '@/lib/auth/admin-emails'
import { prisma } from '@/lib/prisma/prisma'
import { gravatar } from '@/lib/utils/gravatar'

export default async function Page() {
  const user = await me()
  if (!user) {
    return redirect('/')
  }

  const [loans, history, reviews, passkeys] = await Promise.all([
    findMyLoans(),
    findMyLoanHistory(),
    findMyReviews(),
    prisma.passkey.findMany({
      orderBy: { createdAt: 'asc' },
      where: { userId: user.id },
    }),
  ])

  return (
    <>
      <div>
        <Heading as="h1">Mi perfil</Heading>
        <Muted className="mt-2">Tus datos, tus préstamos y tus reseñas.</Muted>
      </div>
      <div className="flex flex-wrap items-start gap-8">
        <div className="flex min-w-0 flex-1 basis-85 flex-col gap-8">
          <ProfileForm
            deleteAccount={deleteMyAccount}
            openLoans={loans.length}
            signOut={signOutAction}
            user={{ ...user, image: user.image || gravatar(user.email) }}
          />
          {!isAdminEmail(user.email) && (
            <MyPasskeys
              passkeys={passkeys.map(({ createdAt, id, lastUsedAt, name }) => ({
                createdAt: createdAt ?? new Date(),
                id,
                lastUsedAt,
                name: name || 'Llave de acceso',
              }))}
            />
          )}
        </div>
        <div className="flex min-w-0 flex-[2_1_380px] flex-col gap-8 phone:order-first">
          <MyLoans history={history} loans={loans} />
          <MyReviews reviews={reviews} />
        </div>
      </div>
    </>
  )
}
