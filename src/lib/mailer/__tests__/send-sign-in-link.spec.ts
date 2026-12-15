// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'

import { sendSignInLink } from '@/lib/mailer/send-sign-in-link'

const sendMail = vi.hoisted(() => vi.fn())
vi.mock('nodemailer', () => ({ createTransport: () => ({ sendMail }) }))

const EMAIL = 'jenny@uco.es'
const LINK = 'https://codex.uco.test/api/auth/magic-link/verify?token=abc123'

describe('sendSignInLink', () => {
  afterEach(() => {
    sendMail.mockReset()
  })

  it('should send the link to the email', async () => {
    await sendSignInLink({ email: EMAIL, url: LINK })

    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: EMAIL,
        text: expect.stringContaining(LINK),
      }),
    )
  })

  it('should say why it failed without naming anyone', async () => {
    sendMail.mockRejectedValue(
      Object.assign(new Error(`550 <${EMAIL}> unknown: ${LINK}`), {
        code: 'EENVELOPE',
      }),
    )

    const failure = sendSignInLink({ email: EMAIL, url: LINK })

    await expect(failure).rejects.toThrow('Mail not sent: EENVELOPE')
    await expect(failure).rejects.not.toThrow(EMAIL)
  })

  it('should not write outside uco.es', async () => {
    await expect(
      sendSignInLink({ email: 'jenny@example.org', url: LINK }),
    ).rejects.toThrow('Mail not sent')
    expect(sendMail).not.toHaveBeenCalled()
  })
})
