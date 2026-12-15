import { betterAuth } from 'better-auth'
import { prismaAdapter } from 'better-auth/adapters/prisma'
import { magicLink } from 'better-auth/plugins'
import { revalidateTag } from 'next/cache'

import { grantAdminRole } from '@/lib/auth/admin-emails'
import { prisma } from '@/lib/prisma/prisma'

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: 'postgresql',
  }),
  user: {
    additionalFields: {
      roles: {
        type: 'string[]',
        required: false,
        input: false,
        defaultValue: ['ROLE_USER'],
      },
    },
  },
  databaseHooks: {
    session: {
      create: {
        after: async ({ userId }) => {
          if (await grantAdminRole(prisma, userId)) {
            revalidateTag('users', { expire: 0 })
          }
        },
      },
    },
  },
  plugins: [
    magicLink({
      sendMagicLink: async ({ email, url }) => {
        const response = await fetch(process.env.MAILER_URL as string, {
          body: JSON.stringify({ identifier: email, url }),
          headers: {
            Authorization: `Bearer ${process.env.MAILER_SECRET}`,
            'Content-Type': 'application/json',
          },
          method: 'POST',
        })

        if (!response.ok) {
          // Not the body: it may repeat the email or the link
          throw new Error(`The mailer answered ${response.status}`)
        }
      },
    }),
  ],
})
