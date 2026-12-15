// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { POST } from '@/app/api/mailer/route'

const sendMail = vi.hoisted(() => vi.fn())
vi.mock('nodemailer', () => ({ createTransport: () => ({ sendMail }) }))

const EMAIL = 'jenny@uco.es'
const LINK = 'https://codex.uco.test/api/auth/magic-link/verify?token=abc123'

const send = (secret = 'secreto') =>
  POST(
    new Request('http://localhost/api/mailer', {
      body: JSON.stringify({ identifier: EMAIL, url: LINK }),
      headers: { Authorization: `Bearer ${secret}` },
      method: 'POST',
    }),
  )

const LEVELS = ['debug', 'error', 'info', 'log', 'warn'] as const
const logged = () =>
  LEVELS.flatMap((level) => vi.mocked(console[level]).mock.calls)
    .flat()
    .map(String)
    .join('\n')

describe('POST /api/mailer', () => {
  beforeEach(() => {
    vi.stubEnv('MAILER_SECRET', 'secreto')
    for (const level of LEVELS) {
      vi.spyOn(console, level).mockImplementation(() => {})
    }
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
    sendMail.mockReset()
  })

  it('should send the link without logging it or the email', async () => {
    const response = await send()

    expect(response.status).toBe(200)
    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: EMAIL,
        text: expect.stringContaining(LINK),
      }),
    )
    expect(logged()).toBe('')
  })

  it('should log why the mail failed without naming anyone', async () => {
    sendMail.mockRejectedValue(
      Object.assign(new Error(`550 <${EMAIL}> unknown: ${LINK}`), {
        code: 'EENVELOPE',
      }),
    )

    const response = await send()

    expect(response.status).toBe(502)
    expect(await response.text()).not.toContain(EMAIL)
    expect(logged()).toContain('EENVELOPE')
    expect(logged()).not.toContain(EMAIL)
    expect(logged()).not.toContain(LINK)
  })

  it('should refuse a wrong secret', async () => {
    expect((await send('otro')).status).toBe(401)
    expect(sendMail).not.toHaveBeenCalled()
  })
})
