import { exec } from 'node:child_process'
import { promisify } from 'node:util'
import {
  GenericContainer,
  type StartedTestContainer,
  Wait,
} from 'testcontainers'

const DATABASE_NAME = 'codex_test'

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
        POSTGRES_DB: DATABASE_NAME,
        POSTGRES_HOST_AUTH_METHOD: 'trust',
      })
      .withName(`testcontainer-db-${process.pid}`)
      .withWaitStrategy(
        Wait.forLogMessage(/database system is ready to accept connections/),
      )

    this.container = await postgreSqlContainer.start()
    this.configureDatabaseConnectionUrl(this.container)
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
    process.env.DATABASE_URL = `postgres://postgres@${host}:${port}/${DATABASE_NAME}`
  }
}
