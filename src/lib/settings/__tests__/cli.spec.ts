// @vitest-environment node
import { execFileSync, spawnSync } from 'node:child_process'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

const TEMPLATE = 'deploy/.env.production.example'
const FILE = 'deploy/.env.production'
const KEYS = 'deploy/.env.keys'

const cli = resolve('src/lib/settings/cli.ts')
const template = resolve(TEMPLATE)
let directory: string

const path = (name: string) => join(directory, name)
const read = (name: string) => readFileSync(path(name), 'utf8')

function settings(args: string[], input = '') {
  const { status, stderr, stdout } = spawnSync('node', [cli, ...args], {
    cwd: directory,
    encoding: 'utf8',
    env: { ...process.env, DATABASE_URL: 'postgres://desarrollo' },
    input,
  })

  return { output: stdout + stderr, status, stdout }
}

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'codex-settings-'))
  mkdirSync(path('deploy'))
  copyFileSync(template, path(TEMPLATE))
})

afterEach(() => {
  rmSync(directory, { force: true, recursive: true })
})

// CI installs dotenvx with mise; elsewhere it may still be missing
const installed = spawnSync('dotenvx', ['--version']).status === 0

describe.skipIf(!installed && !process.env.CI)(
  'settings',
  { timeout: 30_000 },
  () => {
    it('should create encrypted settings with fresh secrets', () => {
      expect(settings(['create']).status).toBe(0)

      expect(read(FILE)).toContain('# Firma las sesiones.')
      expect(read(FILE)).toMatch(/^DATABASE_URL="?encrypted:/m)
      expect(statSync(path(KEYS)).mode & 0o777).toBe(0o600)
      expect(settings(['show']).stdout).toMatch(/^BETTER_AUTH_SECRET=\w{64}$/m)
    })

    it('should not overwrite existing settings or keys', () => {
      writeFileSync(path(KEYS), 'mi clave')

      expect(settings(['create']).status).toBe(1)
      expect(read(KEYS)).toBe('mi clave')
      expect(existsSync(path(FILE))).toBe(false)
    })

    it('should set and show a value exactly as given', () => {
      settings(['create'])
      const url = 'postgres://codex:a$b`c"d%40@db/codex'

      expect(settings(['set', 'DATABASE_URL', url]).status).toBe(0)
      expect(settings(['set', 'MAIL_FROM'], 'codex@uco.es\n').status).toBe(0)

      expect(read(FILE)).not.toContain('codex@uco.es')
      expect(settings(['show']).stdout).toContain(`DATABASE_URL=${url}\n`)
      expect(settings(['show']).stdout).toContain('MAIL_FROM=codex@uco.es\n')
    })

    it('should refuse a name that is not in the template', () => {
      settings(['create'])

      const { output, status } = settings(['set', 'DATABSE_URL', 'secreto'])

      expect(status).toBe(1)
      expect(output).toContain('DATABSE_URL')
      expect(output).not.toContain('secreto')
    })

    it('should list the names without values', () => {
      settings(['create'])

      expect(settings(['names']).stdout.split('\n')).toEqual([
        'DATABASE_URL',
        'BETTER_AUTH_URL',
        'BETTER_AUTH_SECRET',
        'ADMIN_EMAILS',
        'MAILER_DSN',
        'MAIL_FROM',
        'WEBMAIL_URL',
        'GOOGLE_BOOKS_API_KEY',
        '',
      ])
    })

    it('should check that nothing is missing or in plain text', () => {
      settings(['create'])
      writeFileSync(path(FILE), `${read(FILE)}\nEXTRA=secreto\n`)

      const { output, status } = settings(['check'])

      expect(status).toBe(1)
      expect(output).toContain('Falta DATABASE_URL')
      expect(output).toContain('EXTRA está sin cifrar')
      expect(output).not.toContain('secreto')
    })

    it('should run a command only with complete settings', () => {
      settings(['create'])
      const command = ['run', 'sh', '-c', 'echo "$DATABASE_URL"; exit 3']
      expect(settings(command).output).toContain('Falta DATABASE_URL')

      for (const [name, value] of [
        ['DATABASE_URL', 'postgres://produccion'],
        ['BETTER_AUTH_URL', 'https://codex.uco.test'],
        ['ADMIN_EMAILS', 'admin@uco.es'],
        ['MAILER_DSN', 'smtp://codex:s3creto@smtp.uco.test:587'],
        ['MAIL_FROM', 'codex@uco.test'],
        ['WEBMAIL_URL', 'https://webmail.uco.test'],
      ] as const) {
        settings(['set', name, value])
      }

      expect(settings(['check']).status).toBe(0)
      expect(settings(command)).toMatchObject({
        status: 3,
        stdout: 'postgres://produccion\n',
      })
    })

    it('should change the key and keep the values', () => {
      settings(['create'])
      settings(['set', 'DATABASE_URL', 'postgres://codex:a$b@db/codex'])
      const [file, keys, shown] = [read(FILE), read(KEYS), settings(['show'])]

      expect(settings(['rotate']).status).toBe(0)

      expect(read(KEYS)).not.toBe(keys)
      expect(settings(['show']).stdout).toBe(shown.stdout)
      expect(read(FILE).match(/^DOTENV_PUBLIC_KEY/gm)).toHaveLength(1)
      writeFileSync(path(FILE), file)
      expect(settings(['show']).status).toBe(1)
    })

    it('should print the private key alone', () => {
      settings(['create'])

      expect(settings(['key']).stdout).toMatch(/^[0-9a-f]{64}$/)
    })

    it('should not make up another key when it is lost', () => {
      settings(['create'])
      const file = read(FILE)
      rmSync(path(KEYS))

      const { output, status } = settings(['key'])

      expect(status).toBe(1)
      expect(output).toContain('DECRYPTION_FAILED')
      expect(read(FILE)).toBe(file)
      expect(existsSync(path(KEYS))).toBe(false)
    })
  },
)

describe('settings guard', () => {
  const git = (...args: string[]) =>
    execFileSync('git', args, { cwd: directory })

  beforeEach(() => {
    git('init', '-q')
  })

  it('should accept encrypted settings', () => {
    writeFileSync(path(FILE), 'A=encrypted:BB==\n')
    git('add', '-f', 'deploy')

    expect(settings(['guard']).status).toBe(0)
  })

  it.each([KEYS, '.env.keys'])('should refuse %s', (name) => {
    writeFileSync(path(name), 'DOTENV_PRIVATE_KEY_PRODUCTION=abc')
    git('add', '-f', name)

    const { output, status } = settings(['guard'])

    expect(status).toBe(1)
    expect(output).toContain(name)
  })

  it.each([FILE, '.env.production'])(
    'should refuse a plain value staged in %s',
    (name) => {
      writeFileSync(path(name), 'DATABASE_URL=secreto\n')
      git('add', '-f', name)
      writeFileSync(path(name), 'DATABASE_URL=encrypted:BB==\n')

      const { output, status } = settings(['guard'])

      expect(status).toBe(1)
      expect(output).toContain('DATABASE_URL')
      expect(output).not.toContain('secreto')
    },
  )
})

describe('settings template', () => {
  it('should hold no values', () => {
    expect(readFileSync(template, 'utf8')).not.toMatch(/^\w+=./m)
  })
})
