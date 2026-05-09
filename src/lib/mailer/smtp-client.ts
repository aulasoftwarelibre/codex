import * as nodemailer from 'nodemailer'

import { html, text } from '@/lib/mailer/formaters'

export class SmtpClient {
  private transporter: nodemailer.Transporter

  constructor(dsn: string) {
    this.transporter = nodemailer.createTransport(dsn)
  }

  async sendVerificationRequest({
    identifier,
    url,
  }: {
    identifier: string
    url: string
  }) {
    const { host } = new URL(url)

    console.debug('sendVerificationRequest', identifier, url)

    if (!identifier.toLowerCase().endsWith('@uco.es')) {
      throw new Error('La dirección de correo electrónico no es válida.')
    }

    try {
      await this.transporter.sendMail({
        from: process.env.MAIL_FROM as string,
        html: html({ host, url }),
        subject: `Verificación de inicio de sesión en Codex`,
        text: text({ host, url }),
        to: identifier,
      })
    } catch (error) {
      if ((error as Error).message) {
        console.error((error as Error).toString())
      }

      throw error
    }
  }
}
