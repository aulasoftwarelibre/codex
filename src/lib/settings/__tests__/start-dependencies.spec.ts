// @vitest-environment node
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = join(import.meta.dirname, '../../../..')
const read = (file: string) => readFileSync(join(root, file), 'utf8')

const { dependencies } = JSON.parse(read('src/lib/settings/package.json'))

/** The version pnpm-lock.yaml installs for the app. */
function locked(name: string): string | undefined {
  const pattern = new RegExp(
    `^ {6}${name}:\\n.*\\n {8}version: ([^(\\s]+)`,
    'm',
  )

  return pattern.exec(read('pnpm-lock.yaml'))?.[1]
}

describe('the dependencies the image starts with', () => {
  it('should be the prisma and dotenv the app uses', () => {
    expect(dependencies.prisma).toBe(locked('prisma'))
    expect(dependencies.dotenv).toBe(locked('dotenv'))
  })

  it('should be the dotenvx mise installs', () => {
    const [, version] = /^dotenvx = "(.+)"$/m.exec(read('mise.toml')) ?? []

    expect(dependencies['@dotenvx/dotenvx']).toBe(version)
  })
})
