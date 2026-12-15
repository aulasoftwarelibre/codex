import type { PrismaClient } from '@prisma/client'

import { lockAdmins } from '@/core/user/infrastructure/persistence/admins-lock'
import { pluralize } from '@/lib/utils/pluralize'

export interface DeleteUserChange {
  /** Typed to confirm: it must be theirs, whatever the capitals. */
  email: string
  id: string
}

export type DeleteUserRefusal = {
  field: 'email' | 'id'
  message: string
}

/**
 * Removes the user with their sessions, accounts, passkeys and reviews. Their
 * past loans stay without a borrower.
 */
export class DeleteUserCommand {
  constructor(private readonly prisma: PrismaClient) {}

  with(change: DeleteUserChange): Promise<DeleteUserRefusal | undefined> {
    return this.prisma.$transaction(async (transaction) => {
      await lockAdmins(transaction)
      // A loan being opened for them waits, and then finds them gone
      await transaction.$executeRaw`SELECT 1 FROM "User" WHERE id = ${change.id} FOR UPDATE`

      const user = await transaction.user.findUnique({
        include: { _count: { select: { Loan: true } } },
        where: { id: change.id },
      })
      if (!user) return { field: 'id', message: 'Este usuario ya no existe.' }

      if (user.email?.toLowerCase() !== change.email.trim().toLowerCase())
        return {
          field: 'email',
          message: 'El correo no coincide con el del usuario.',
        }

      const loans = user._count.Loan
      if (loans > 0)
        return {
          field: 'id',
          message: `Tiene ${pluralize(loans, 'préstamo abierto', 'préstamos abiertos')}: antes hay que registrar su devolución.`,
        }

      if (user.roles.includes('ROLE_ADMIN')) {
        const admins = await transaction.user.count({
          where: { roles: { has: 'ROLE_ADMIN' } },
        })
        if (admins <= 1)
          return {
            field: 'id',
            message: 'Codex necesita al menos un administrador.',
          }
      }

      await transaction.user.delete({ where: { id: user.id } })

      return undefined
    })
  }
}
