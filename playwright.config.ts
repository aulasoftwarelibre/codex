import dotenv from 'dotenv'
import { defineConfig, devices } from 'next/experimental/testmode/playwright'

const PORT = process.env.PORT || 3100
const baseURL = `http://localhost:${PORT}`

dotenv.config({
  path: '.env.test',
})

// eslint-disable-next-line import/no-default-export
export default defineConfig({
  fullyParallel: false,
  projects: [
    // Setup project
    { name: 'setup', testMatch: /.*\.setup\.ts/ },
    {
      dependencies: ['setup'],
      name: 'Desktop Chrome',
      testIgnore: /.*\.touch\.spec\.ts/,
      testMatch: /.*\.spec\.ts/,
      use: {
        ...devices['Desktop Chrome'],
      },
    },
    // Only the tests that need a finger: name them `*.touch.spec.ts`
    {
      dependencies: ['setup'],
      name: 'Touch phone',
      testMatch: /.*\.touch\.spec\.ts/,
      use: {
        ...devices['Pixel 7'],
      },
    },
  ],
  reporter: process.env.CI ? 'blob' : 'html',
  retries: 3,
  testDir: './e2e',
  use: {
    baseURL,
    trace: 'retry-with-trace',
  },
  webServer: {
    command: `pnpm run build && pnpm run start -p ${PORT}`,
    reuseExistingServer: !process.env.CI,
    url: baseURL,
  },
  workers: 1,
})
