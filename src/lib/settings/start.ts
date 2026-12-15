// Starts the production image: decrypt, check, migrate and serve
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

import { decrypt, KEY_NAME, SettingsError } from './dotenvx.ts'
import { problemsIn } from './rules.ts'

const FILE = '/settings/.env.production'
const APP = '/app'

function loadSettings(): void {
  if (!existsSync(FILE)) {
    throw new SettingsError(`Falta el archivo de ajustes ${FILE}`)
  }

  if (!process.env[KEY_NAME]) {
    throw new SettingsError(`Falta la clave privada ${KEY_NAME}`)
  }

  const settings = decrypt(FILE)
  const problems = problemsIn(settings)

  if (problems.length > 0) {
    throw new SettingsError(problems.join('\n'))
  }

  Object.assign(process.env, settings)
  delete process.env[KEY_NAME]
}

function migrate(): void {
  const { status } = spawnSync('prisma', ['migrate', 'deploy'], {
    cwd: import.meta.dirname,
    stdio: 'inherit',
  })

  if (status !== 0) {
    throw new SettingsError('No se han podido aplicar las migraciones')
  }
}

/** Like the `server.js` Next.js generates, which fixes the configuration at build time. */
function serve(): void {
  process.chdir(APP)
  const { config } = JSON.parse(
    readFileSync('.next/required-server-files.json', 'utf8'),
  )
  config.experimental.serverActions = {
    ...config.experimental.serverActions,
    allowedOrigins: [new URL(process.env.BETTER_AUTH_URL as string).host],
  }
  process.env.__NEXT_PRIVATE_STANDALONE_CONFIG = JSON.stringify(config)

  const require = createRequire(`${APP}/`)
  require('next')
  const { startServer } = require('next/dist/server/lib/start-server')
  startServer({
    allowRetry: false,
    config,
    dir: APP,
    hostname: '0.0.0.0',
    isDev: false,
    port: Number(process.env.PORT) || 3000,
  })
}

try {
  loadSettings()
  migrate()
  serve()
} catch (error) {
  if (!(error instanceof SettingsError)) {
    throw error
  }

  console.error(`Codex no puede arrancar:\n${error.message}`)
  process.exit(1)
}
