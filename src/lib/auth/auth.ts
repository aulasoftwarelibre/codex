import { betterAuth } from 'better-auth'
import { prismaAdapter } from 'better-auth/adapters/prisma'
import { magicLink } from 'better-auth/plugins'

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
        defaultValue: ['ROLE_USER'],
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
          const body = await response.json()
          throw new Error(JSON.stringify(body))
        }
      },
    }),
  ],
})
