// @vitest-environment node
import { afterEach, describe, expect, it } from 'vitest'

import { markPasskeyUsed } from '@/lib/auth/passkey-use'
import { prisma } from '@/lib/prisma/prisma'

const EMAIL = 'passkey-use-spec@uco.es'

afterEach(async () => {
  await prisma.user.deleteMany({ where: { email: EMAIL } })
})

describe('markPasskeyUsed', () => {
  it('records when the passkey was used, and only that one', async () => {
    const user = await prisma.user.create({
      data: { email: EMAIL, emailVerified: true, name: 'Use' },
    })
    const data = {
      backedUp: false,
      counter: 0,
      deviceType: 'singleDevice',
      publicKey: 'key',
      userId: user.id,
    }
    const used = await prisma.passkey.create({
      data: { ...data, credentialID: 'cred-used' },
    })
    const other = await prisma.passkey.create({
      data: { ...data, credentialID: 'cred-other' },
    })

    await markPasskeyUsed(prisma, 'cred-used')

    const after = await prisma.passkey.findUniqueOrThrow({
      where: { id: used.id },
    })
    expect(after.lastUsedAt).toBeInstanceOf(Date)
    expect(
      (await prisma.passkey.findUniqueOrThrow({ where: { id: other.id } }))
        .lastUsedAt,
    ).toBeNull()
  })
})
