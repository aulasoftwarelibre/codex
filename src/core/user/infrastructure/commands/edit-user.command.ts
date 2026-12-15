import type { PrismaClient } from '@prisma/client'

import { lockAdmins } from '@/core/user/infrastructure/persistence/admins-lock'
import { isAdminEmail } from '@/lib/auth/admin-emails'
import { gravatar } from '@/lib/utils/gravatar'

export interface EditUserChange {
  /** Already without capitals. */
  email: string
  id: string
  isAdmin: boolean
  isMember: boolean
  /** Empty for none: the user is shown by their email. */
  name: string
}

export type EditUserRefusal = {
  field: 'email' | 'id' | 'isAdmin'
  message: string
}

const ADMIN = 'ROLE_ADMIN'
const MEMBER = 'ROLE_MEMBER'

const withRole = (roles: string[], role: string, has: boolean) =>
  has
    ? roles.includes(role)
      ? roles
      : [...roles, role]
    : roles.filter((r) => r !== role)

/** An admin's change to someone's details and roles: all of it or nothing. */
export class EditUserCommand {
  constructor(private readonly prisma: PrismaClient) {}

  with(change: EditUserChange): Promise<EditUserRefusal | undefined> {
    return this.prisma.$transaction(async (transaction) => {
      await lockAdmins(transaction)

      const user = await transaction.user.findUnique({
        where: { id: change.id },
      })
      if (!user) return { field: 'id', message: 'Este usuario ya no existe.' }

      const taken = await transaction.user.findFirst({
        where: {
          email: { equals: change.email, mode: 'insensitive' },
          NOT: { id: user.id },
        },
      })
      if (taken)
        return {
          field: 'email',
          message: 'Ya hay otro usuario con este correo.',
        }

      if (user.roles.includes(ADMIN) && !change.isAdmin) {
        if (isAdminEmail(change.email))
          return {
            field: 'isAdmin',
            message:
              'Su correo está en ADMIN_EMAILS: recupera el rol cada vez que inicia sesión.',
          }
        const admins = await transaction.user.count({
          where: { roles: { has: ADMIN } },
        })
        if (admins <= 1)
          return {
            field: 'isAdmin',
            message: 'Codex necesita al menos un administrador.',
          }
      }

      const moved = user.email?.toLowerCase() !== change.email

      await transaction.user.update({
        data: {
          email: change.email,
          ...(moved && { emailVerified: false, image: gravatar(change.email) }),
          name: change.name || null,
          roles: withRole(
            withRole(user.roles, MEMBER, change.isMember),
            ADMIN,
            change.isAdmin,
          ),
          version: { increment: 1 },
        },
        where: { id: user.id },
      })
      // Sign-in links now go to another address: whoever held the old one is out
      if (moved)
        await transaction.session.deleteMany({ where: { userId: user.id } })

      return undefined
    })
  }
}
