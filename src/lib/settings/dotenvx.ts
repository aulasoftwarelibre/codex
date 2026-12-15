import { spawnSync } from 'node:child_process'
import { dirname, join } from 'node:path'

export const KEY_NAME = 'DOTENV_PRIVATE_KEY_PRODUCTION'

/** A failure already explained to the person, without any value. */
export class SettingsError extends Error {}

// The key lives in .env.keys or the environment, never in another store
const LOCAL_KEY = {
  decrypt: ['--no-armor', '--no-native'],
  encrypt: ['--no-armor', '--no-native', '--no-1password', '--no-bitwarden'],
  get: ['--no-armor', '--no-native', '--no-1password', '--no-bitwarden'],
  keypair: ['--no-armor', '--no-native', '--no-1password', '--no-bitwarden'],
  set: ['--no-armor', '--no-native', '--no-1password', '--no-bitwarden'],
}

export function dotenvx(
  command: keyof typeof LOCAL_KEY,
  file: string,
  ...options: string[]
): string {
  // Only what it needs: `get` prefers the environment to the file
  const { HOME, NODE_ENV, PATH, [KEY_NAME]: key } = process.env
  const result = spawnSync(
    'dotenvx',
    [
      command,
      ...LOCAL_KEY[command],
      '-f',
      file,
      // By default it looks for the keys in the current directory
      '-fk',
      join(dirname(file), '.env.keys'),
      ...options,
    ],
    {
      encoding: 'utf8',
      env: { HOME, NODE_ENV, PATH, ...(key && { [KEY_NAME]: key }) },
    },
  )

  if (result.error) {
    throw new SettingsError(
      'No se encuentra dotenvx. Instálalo con: mise install',
    )
  }

  if (result.status !== 0) {
    // Only the code: the rest is not ours to show
    const [code = ''] = result.stderr.match(/\[[A-Z_]+\]/) ?? []

    throw new SettingsError(
      `dotenvx ${command} ha fallado ${code}. Comprueba que ${KEY_NAME} es la clave de este archivo.`,
    )
  }

  return result.stdout
}

export function decrypt(file: string): Record<string, string> {
  const values: Record<string, string> = JSON.parse(
    dotenvx('get', file, '--strict'),
  )

  return Object.fromEntries(
    Object.entries(values).filter(
      ([name]) => !name.startsWith('DOTENV_PUBLIC_KEY'),
    ),
  )
}
