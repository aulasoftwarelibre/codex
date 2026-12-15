import { Prisma, type PrismaClient } from '@prisma/client'
import { ulid } from 'ulid'

import { gravatar } from '@/lib/utils/gravatar'

export interface RegisterUserChange {
  /** Already without capitals. */
  email: string
  isAdmin: boolean
  isMember: boolean
  /** Empty for none: the user is shown by their email. */
  name: string
}

export type RegisterUserRefusal = { field: 'email'; message: string }

const TAKEN: RegisterUserRefusal = {
  field: 'email',
  message: 'Ya hay otro usuario con este correo.',
}

/** An admin registers someone, who signs in later with the usual link. */
export class RegisterUserCommand {
  constructor(private readonly prisma: PrismaClient) {}

  async with(
    change: RegisterUserChange,
  ): Promise<RegisterUserRefusal | undefined> {
    const taken = await this.prisma.user.findFirst({
      where: { email: { equals: change.email, mode: 'insensitive' } },
    })
    if (taken) return TAKEN

    try {
      await this.prisma.user.create({
        data: {
          email: change.email,
          id: ulid().toLowerCase(),
          image: gravatar(change.email),
          name: change.name || null,
          roles: [
            'ROLE_USER',
            ...(change.isMember ? ['ROLE_MEMBER'] : []),
            ...(change.isAdmin ? ['ROLE_ADMIN'] : []),
          ],
        },
      })
    } catch (error) {
      // Another request registered the same address between the check and the write
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      )
        return TAKEN
      throw error
    }

    return undefined
  }
}
