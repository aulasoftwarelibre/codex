import { exec } from 'node:child_process'
import { promisify } from 'node:util'
import {
  GenericContainer,
  type StartedTestContainer,
  Wait,
} from 'testcontainers'

const DATABASE_NAME = 'codex_test'
const ROLE_NAME = 'codex'

const execAsync = promisify(exec)

export class PostgreSqlTestContainer {
  private static instance: PostgreSqlTestContainer
  private container?: StartedTestContainer

  private constructor() {}

  public static getInstance(): PostgreSqlTestContainer {
    if (!PostgreSqlTestContainer.instance) {
      PostgreSqlTestContainer.instance = new PostgreSqlTestContainer()
    }

    return PostgreSqlTestContainer.instance
  }

  public async start(): Promise<void> {
    if (this.container) {
      return
    }

    await this.initializePostgreSqlContainer()
    await this.initializeSchema()
    // Migrated without it: only to copy the database for each worker
    await this.execute(`ALTER ROLE ${ROLE_NAME} CREATEDB`)
  }

  public async stop(): Promise<void> {
    if (!this.container) {
      return
    }

    await this.container.stop()
    this.container = undefined
  }

  private async initializePostgreSqlContainer(): Promise<void> {
    const postgreSqlContainer = new GenericContainer('postgres:16')
      .withCommand(['postgres', '-c', 'fsync=off'])
      .withExposedPorts(5432)
      .withEnvironment({
        POSTGRES_HOST_AUTH_METHOD: 'trust',
      })
      .withName(`testcontainer-db-${process.pid}`)
      .withWaitStrategy(
        // The first time is the temporary server that initializes the image
        Wait.forLogMessage(/database system is ready to accept connections/, 2),
      )

    this.container = await postgreSqlContainer.start()
    // As in production (docs/instalacion.md): the role only owns its database
    await this.execute(
      `CREATE ROLE ${ROLE_NAME} LOGIN`,
      `CREATE DATABASE ${DATABASE_NAME} OWNER ${ROLE_NAME} ENCODING 'UTF8' TEMPLATE template0`,
      `REVOKE ALL ON DATABASE ${DATABASE_NAME} FROM PUBLIC`,
    )
    this.configureDatabaseConnectionUrl(this.container)
  }

  private async execute(...statements: string[]): Promise<void> {
    const result = await this.container?.exec([
      'psql',
      '-U',
      'postgres',
      '-v',
      'ON_ERROR_STOP=1',
      ...statements.flatMap((statement) => ['-c', statement]),
    ])

    if (result?.exitCode !== 0) {
      throw new Error(`Error during preparing the database: ${result?.output}`)
    }
  }

  private async initializeSchema(): Promise<void> {
    try {
      await execAsync('pnpm exec prisma migrate deploy')
    } catch (error) {
      throw new Error('Error during creating schema', {
        cause: error,
      })
    }
  }

  private configureDatabaseConnectionUrl(container: StartedTestContainer) {
    const host = container.getHost()
    const port = container.getMappedPort(5432)
    process.env.DATABASE_URL = `postgres://${ROLE_NAME}@${host}:${port}/${DATABASE_NAME}`
  }
}
