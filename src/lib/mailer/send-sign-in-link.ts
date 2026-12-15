import { SmtpClient } from '@/lib/mailer/smtp-client'

export async function sendSignInLink({
  email,
  url,
}: {
  email: string
  url: string
}): Promise<void> {
  try {
    await new SmtpClient(
      process.env.MAILER_DSN as string,
    ).sendVerificationRequest({ identifier: email, url })
  } catch (error) {
    // The message may carry the email or the link: keep only the code
    const { code = 'UNKNOWN' } = error as { code?: string }

    throw new Error(`Mail not sent: ${code}`)
  }
}
