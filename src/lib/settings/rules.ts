export type Settings = Record<string, string | undefined>

const REQUIRED = [
  'DATABASE_URL',
  'BETTER_AUTH_URL',
  'BETTER_AUTH_SECRET',
  'ADMIN_EMAILS',
  'MAILER_URL',
  'MAILER_SECRET',
  'WEBMAIL_URL',
]
const OWN_MAILER = ['MAILER_DSN', 'MAIL_FROM']

const EXAMPLE = /CHANGE_ME|DEV_SECRET|\bexample\.(com|net|org)\b/i

const toUrl = (value = '') => (URL.canParse(value) ? new URL(value) : undefined)

function usesOwnMailer({ BETTER_AUTH_URL, MAILER_URL }: Settings): boolean {
  const mailer = toUrl(MAILER_URL)

  return (
    !!mailer &&
    /^\/api\/mailer\/?$/.test(mailer.pathname) &&
    ['localhost', '127.0.0.1', toUrl(BETTER_AUTH_URL)?.hostname].includes(
      mailer.hostname,
    )
  )
}

function problemWith(name: string, value = ''): string | undefined {
  if (!value.trim()) {
    return `Falta ${name}`
  }

  if (EXAMPLE.test(value)) {
    return `${name} conserva un valor de ejemplo`
  }

  if (name.endsWith('_URL') && !toUrl(value)) {
    return `${name} no es una dirección válida`
  }

  if (name === 'BETTER_AUTH_URL' && !value.startsWith('https://')) {
    return `${name} debe empezar por https://`
  }

  if (name === 'BETTER_AUTH_SECRET' && value.length < 32) {
    return `${name} debe tener 32 caracteres o más`
  }
}

/** What stops Codex from starting. Names the variables, never their values. */
export function problemsIn(settings: Settings): string[] {
  const names = usesOwnMailer(settings)
    ? [...REQUIRED, ...OWN_MAILER]
    : REQUIRED

  return names
    .map((name) => problemWith(name, settings[name]))
    .filter((problem) => problem !== undefined)
}

const ENCRYPTED = /^(["']?)encrypted:[\w+/=]+\1$/

/** The variables an env file holds without encrypting, commented ones included. */
export function plainNames(source: string): string[] {
  return source.split(/\r?\n/).flatMap((line, index) => {
    const [, comment, name, separator, value = ''] =
      line.match(
        /^\s*(#?)\s*(?:export\s+)?([A-Za-z_]\w*)\s*([=:])\s*(.*?)\s*$/,
      ) ?? []

    if (!name) {
      return /^\s*(#|$)/.test(line) ? [] : [`línea ${index + 1}`]
    }

    if (comment && (separator === ':' || name !== name.toUpperCase())) {
      return []
    }

    return value === '' ||
      name.startsWith('DOTENV_PUBLIC_KEY') ||
      ENCRYPTED.test(value)
      ? []
      : [name]
  })
}
