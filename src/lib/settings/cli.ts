import { execFileSync, spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import {
  copyFileSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createInterface } from 'node:readline/promises'
import { Writable } from 'node:stream'

import { decrypt, dotenvx, KEY_NAME, SettingsError } from './dotenvx.ts'
import { plainNames, problemsIn } from './rules.ts'

const TEMPLATE = 'deploy/.env.production.example'
const FILE = 'deploy/.env.production'
const KEYS = 'deploy/.env.keys'

const GENERATED = ['BETTER_AUTH_SECRET', 'MAILER_SECRET']

const templateNames = () =>
  [...readFileSync(TEMPLATE, 'utf8').matchAll(/^(\w+)=/gm)].map(
    ([, name]) => name as string,
  )

function settings(): Record<string, string> {
  if (!existsSync(FILE)) {
    throw new SettingsError(
      `No existe ${FILE}. Créalo con: mise run settings:create`,
    )
  }

  return decrypt(FILE)
}

function store(file: string, values: Record<string, string>): void {
  for (const [name, value] of Object.entries(values)) {
    // dotenvx expands `$` when it reads the value
    dotenvx('set', file, '--', name, value.replaceAll('$', '\\$'))
  }

  const stored = decrypt(file)

  for (const [name, value] of Object.entries(values)) {
    if (stored[name] !== value) {
      throw new SettingsError(`${name} no se guarda igual. Revisa el valor.`)
    }
  }
}

/** Encrypts the source with a new key and, once filled in, keeps both. */
function encrypt(source: string, fill?: (file: string) => void): void {
  const directory = mkdtempSync(join(tmpdir(), 'codex-'))
  const file = join(directory, '.env.production')

  try {
    writeFileSync(file, source, { mode: 0o600 })
    dotenvx('encrypt', file)
    fill?.(file)
    copyFileSync(join(directory, '.env.keys'), KEYS)
    copyFileSync(file, FILE)
  } finally {
    rmSync(directory, { force: true, recursive: true })
  }
}

function create(): void {
  for (const file of [FILE, KEYS]) {
    if (existsSync(file)) {
      throw new SettingsError(`Ya existe ${file}: no se ha cambiado nada.`)
    }
  }

  encrypt(
    readFileSync(TEMPLATE, 'utf8')
      .replace(/^# Plantilla:[\s\S]*?\n\n/m, '\n')
      .replace(/^(\w+)=$/gm, (line, name) =>
        GENERATED.includes(name)
          ? `${line}${randomBytes(32).toString('hex')}`
          : line,
      ),
  )
  console.log(`Creados ${FILE} y su clave, ${KEYS}. Guarda la clave.`)
}

async function ask(name: string): Promise<string> {
  const { isTTY } = process.stdin
  const silent = new Writable({ write: (_chunk, _encoding, done) => done() })
  const input = createInterface({
    input: process.stdin,
    output: silent,
    terminal: isTTY,
  })

  if (isTTY) {
    process.stderr.write(`${name} (no se muestra): `)
  }

  try {
    for await (const line of input) {
      return line
    }

    return ''
  } finally {
    input.close()

    if (isTTY) {
      process.stderr.write('\n')
    }
  }
}

async function set(name?: string, given?: string): Promise<void> {
  if (!name || !templateNames().includes(name)) {
    throw new SettingsError(
      `${name ?? 'El nombre vacío'} no es un ajuste de Codex. Consulta ${TEMPLATE}.`,
    )
  }

  settings()
  store(FILE, { [name]: given ?? (await ask(name)) })
  console.log(`${name} guardado.`)
}

function show(): void {
  for (const [name, value] of Object.entries(settings())) {
    console.log(`${name}=${value}`)
  }
}

function check(): void {
  const values = settings()
  const problems = [
    ...problemsIn(values),
    ...plainNames(readFileSync(FILE, 'utf8')).map(
      (name) => `${name} está sin cifrar`,
    ),
  ]

  if (problems.length > 0) {
    throw new SettingsError(problems.join('\n'))
  }
}

function rotate(): void {
  const values = settings()
  const source = readFileSync(FILE, 'utf8')
    .replace(/^#\/-+\[DOTENV_PUBLIC_KEY\][\s\S]*?^DOTENV_PUBLIC_KEY.*\n+/m, '')
    .replace(/^(\w+)=.*$/gm, '$1=')

  encrypt(source, (file) => store(file, values))
  console.log(`Clave cambiada. La nueva está en ${KEYS}: guárdala.`)
}

function run([command, ...args]: string[]): void {
  check()

  if (!command) {
    throw new SettingsError('Falta el comando que quieres ejecutar.')
  }

  const { [KEY_NAME]: _key, ...environment } = process.env
  const { status } = spawnSync(command, args, {
    env: { ...environment, ...settings() },
    stdio: 'inherit',
  })
  process.exitCode = status ?? 1
}

/** Refuses what git is about to keep, not what is on disk. */
function guard(): void {
  const git = (...args: string[]) =>
    execFileSync('git', args, { encoding: 'utf8' })
  const tracked = (pattern: string) =>
    git('ls-files', '-z', '--', pattern).split('\0').filter(Boolean)

  const problems = [
    ...tracked('*.env.keys*').map(
      (file) => `${file} contiene la clave privada: nunca va al repositorio`,
    ),
    ...tracked('*.env.production').flatMap((file) =>
      plainNames(git('show', `:./${file}`)).map(
        (name) => `${file}: ${name} está sin cifrar`,
      ),
    ),
  ]

  if (problems.length > 0) {
    throw new SettingsError(problems.join('\n'))
  }
}

const [command, ...args] = process.argv.slice(2)
const commands: Record<string, () => void | Promise<void>> = {
  check: () => {
    check()
    console.log('Los ajustes están completos y cifrados.')
  },
  create,
  guard,
  key: () => {
    // Without the right key, dotenvx makes a new one and spoils the file
    settings()
    process.stdout.write(dotenvx('keypair', FILE, KEY_NAME).trim())
  },
  names: () => {
    for (const name of Object.keys(settings())) {
      console.log(name)
    }
  },
  rotate,
  run: () => run(args[0] === '--' ? args.slice(1) : args),
  set: () => set(...args),
  show,
}

try {
  const action = commands[command ?? '']

  if (!action) {
    throw new SettingsError(`Uso: ${Object.keys(commands).join(' | ')}`)
  }

  await action()
} catch (error) {
  if (!(error instanceof SettingsError)) {
    throw error
  }

  console.error(error.message)
  process.exitCode = 1
}
