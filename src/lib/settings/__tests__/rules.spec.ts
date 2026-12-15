// @vitest-environment node
import { describe, expect, it } from 'vitest'

import { plainNames, problemsIn } from '@/lib/settings/rules'

const settings = {
  ADMIN_EMAILS: 'admin@uco.es',
  BETTER_AUTH_SECRET: 'k3NfQ0vLr8sYt2WzXc6Vb9Mn4Jh7Gd1P',
  BETTER_AUTH_URL: 'https://codex.uco.test',
  DATABASE_URL: 'postgres://codex:s3creto@db.uco.test:5432/codex',
  MAILER_SECRET: 'otro-secreto',
  MAILER_URL: 'https://mailer.uco.test/send',
  WEBMAIL_URL: 'https://webmail.uco.test',
}

describe('problemsIn', () => {
  it('should accept complete settings', () => {
    expect(problemsIn(settings)).toEqual([])
  })

  it.each(Object.keys(settings))(
    'should name %s when it is missing',
    (name) => {
      expect(problemsIn({ ...settings, [name]: ' ' })).toEqual([
        `Falta ${name}`,
      ])
    },
  )

  it.each([
    ['BETTER_AUTH_SECRET', 'DEV_SECRET_12345'],
    ['MAILER_SECRET', 'CHANGE_ME'],
    ['BETTER_AUTH_URL', 'https://codex.example.org'],
  ])('should name %s when it keeps an example value', (name, value) => {
    const problems = problemsIn({ ...settings, [name]: value })

    expect(problems).toEqual([`${name} conserva un valor de ejemplo`])
  })

  it('should not repeat the value of an address it cannot read', () => {
    const problems = problemsIn({ ...settings, DATABASE_URL: 'sin-esquema' })

    expect(problems).toEqual(['DATABASE_URL no es una dirección válida'])
  })

  it('should refuse a public address without HTTPS', () => {
    const problems = problemsIn({
      ...settings,
      BETTER_AUTH_URL: 'http://localhost:3000',
    })

    expect(problems).toEqual(['BETTER_AUTH_URL debe empezar por https://'])
  })

  it('should refuse a short session secret', () => {
    expect(problemsIn({ ...settings, BETTER_AUTH_SECRET: 'corto' })).toEqual([
      'BETTER_AUTH_SECRET debe tener 32 caracteres o más',
    ])
  })

  it.each([
    'http://localhost:3000/api/mailer',
    'https://codex.uco.test/api/mailer/',
  ])('should ask for the SMTP settings when the mailer is %s', (url) => {
    expect(problemsIn({ ...settings, MAILER_URL: url })).toEqual([
      'Falta MAILER_DSN',
      'Falta MAIL_FROM',
    ])
  })
})

describe('plainNames', () => {
  it('should accept encrypted values, comments and empty values', () => {
    const source = [
      '#/--- header ---/',
      'DOTENV_PUBLIC_KEY_PRODUCTION="03b8e1"',
      '# NOTA: para qué sirve',
      'A=encrypted:BB43Hgj+/a==',
      'B="encrypted:BB43Hgj+/a=="',
      'C=',
      '',
    ].join('\n')

    expect(plainNames(source)).toEqual([])
  })

  it('should name every plain value', () => {
    const source = [
      'A=secreto',
      'export B="otro"',
      'C=encrypted:BB43==#resto',
      'D: secreto',
      '# E=antiguo',
    ].join('\n')

    expect(plainNames(source)).toEqual(['A', 'B', 'C', 'D', 'E'])
  })

  it('should point at a line it cannot read', () => {
    expect(plainNames('A=encrypted:BB==\nsuelto')).toEqual(['línea 2'])
  })
})
