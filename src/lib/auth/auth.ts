import { passkey } from '@better-auth/passkey'
import { betterAuth } from 'better-auth'
import { prismaAdapter } from 'better-auth/adapters/prisma'
import {
  APIError,
  createAuthMiddleware,
  getSessionFromCtx,
} from 'better-auth/api'
import { magicLink, oneTimeToken } from 'better-auth/plugins'
import { revalidateTag } from 'next/cache'

import {
  grantAdminRole,
  isAdminEmail,
  removePasskeysOfAdminEmail,
} from '@/lib/auth/admin-emails'
import { generateAppCode } from '@/lib/auth/app-code'
import { markPasskeyUsed } from '@/lib/auth/passkey-use'
import { prisma } from '@/lib/prisma/prisma'

// Passkeys belong to this domain: made on one, they do not work on another
const publicUrl = process.env.BETTER_AUTH_URL
  ? new URL(process.env.BETTER_AUTH_URL)
  : undefined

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
  hooks: {
    // The code for the installed app goes only through its server actions
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path.startsWith('/one-time-token') && ctx.request) {
        throw new APIError('NOT_FOUND')
      }

      // Rescue accounts have no passkeys: see docs/adr/0001
      if (
        ctx.path === '/passkey/generate-register-options' ||
        ctx.path === '/passkey/verify-registration'
      ) {
        const session = await getSessionFromCtx(ctx)
        if (session && isAdminEmail(session.user.email)) {
          throw new APIError('FORBIDDEN')
        }
      }

      if (ctx.path === '/passkey/verify-authentication') {
        const credentialID = (ctx.body as { response?: { id?: unknown } })
          ?.response?.id
        const owner =
          typeof credentialID === 'string'
            ? await prisma.passkey.findFirst({
                select: { user: { select: { email: true } } },
                where: { credentialID },
              })
            : null
        if (owner && isAdminEmail(owner.user.email ?? '')) {
          throw new APIError('FORBIDDEN')
        }
      }
    }),
  },
  databaseHooks: {
    session: {
      create: {
        after: async ({ userId }) => {
          await removePasskeysOfAdminEmail(prisma, userId)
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
    passkey({
      authentication: {
        afterVerification: async ({ clientData }) => {
          await markPasskeyUsed(prisma, String(clientData.id))
        },
      },
      origin: publicUrl?.origin,
      rpID: publicUrl?.hostname,
      rpName: 'Codex',
    }),
    oneTimeToken({
      expiresIn: 5,
      generateToken: async () => generateAppCode(),
      storeToken: 'hashed',
    }),
  ],
})
