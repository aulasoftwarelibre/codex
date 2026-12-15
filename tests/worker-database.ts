import { Client } from 'pg'

const TEMPLATE_URL = new URL(process.env.DATABASE_URL as string)
const TEMPLATE = TEMPLATE_URL.pathname.slice(1)
const DATABASE = `${TEMPLATE}_${process.env.VITEST_POOL_ID}`
const DUPLICATE_DATABASE = '42P04'

const workerUrl = new URL(TEMPLATE_URL)
workerUrl.pathname = DATABASE
process.env.DATABASE_URL = workerUrl.href

// A worker's own database, so its tests can commit without other workers seeing it.
export async function createWorkerDatabase(): Promise<void> {
  const maintenanceUrl = new URL(TEMPLATE_URL)
  maintenanceUrl.pathname = 'postgres'
  const client = new Client({ connectionString: maintenanceUrl.href })
  await client.connect()

  try {
    await client.query(`CREATE DATABASE "${DATABASE}" TEMPLATE "${TEMPLATE}"`)
  } catch (error) {
    if ((error as { code?: string }).code !== DUPLICATE_DATABASE) throw error
  } finally {
    await client.end()
  }
}
