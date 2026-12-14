import { beforeAll, beforeEach } from 'vitest'

import { createWorkerDatabase } from './worker-database'

// Imported after worker-database, which points DATABASE_URL to this worker.
const { prisma } = await import('@/lib/prisma/prisma')

beforeAll(createWorkerDatabase)

beforeEach(async () => {
  await prisma.$executeRaw`
    DO $$
    BEGIN
      EXECUTE (
        SELECT 'TRUNCATE ' || string_agg(format('%I', tablename), ', ') || ' CASCADE'
        FROM pg_tables
        WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'
      );
    END $$`
})
