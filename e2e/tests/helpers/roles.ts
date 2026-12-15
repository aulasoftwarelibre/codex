import { prisma } from './prisma'

export function setRoles(email: string, roles: string[]) {
  return prisma.user.update({ data: { roles }, where: { email } })
}
