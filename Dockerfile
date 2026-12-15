FROM node:26-alpine@sha256:86e5f875d14818ce8131f24a3e8936c20694140045b8f03b645e60534852424e AS base
    RUN npm install -g pnpm@12.29.0

# Install dependencies only when needed
FROM base AS deps
    # Check https://github.com/nodejs/docker-node/tree/b4117f9333da4138b03a546ec926ef50a31506c3#nodealpine to understand why libc6-compat might be needed.
    RUN apk add --no-cache libc6-compat
    WORKDIR /app

    COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
    RUN pnpm install --frozen-lockfile


# Rebuild the source code only when needed
FROM base AS builder
    WORKDIR /app
    COPY --from=deps /app/node_modules ./node_modules
    COPY . .

    # Next.js collects completely anonymous telemetry data about general usage.
    # Learn more here: https://nextjs.org/telemetry
    # Uncomment the following line in case you want to disable telemetry during the build.
    ENV NEXT_TELEMETRY_DISABLED=1

    RUN pnpm run build

# Production image, copy all the files and run next
FROM base AS runner
    WORKDIR /app

    ENV NODE_ENV=production
    # Uncomment the following line in case you want to disable telemetry during runtime.
    ENV NEXT_TELEMETRY_DISABLED=1

    RUN addgroup --system --gid 1001 nodejs
    RUN adduser --system --uid 1001 nextjs

    COPY --from=builder /app/public ./public

    # Set the correct permission for prerender cache
    RUN mkdir .next
    RUN chown nextjs:nodejs .next

    # Automatically leverage output traces to reduce image size
    # https://nextjs.org/docs/advanced-features/output-file-tracing
    COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
    COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

    # Prisma and dotenvx, kept apart from the standalone bundle, to start up
    RUN apk add --no-cache openssl
    COPY --from=builder /app/prisma.config.ts /start/
    COPY --from=builder /app/prisma /start/prisma
    # With its own lockfile: the app's does not cover these
    COPY --from=builder /app/src/lib/settings/package.json /app/src/lib/settings/package-lock.json /start/
    RUN cd /start && npm ci --no-audit --no-fund && npm cache clean --force
    WORKDIR /start
    COPY --from=builder /app/src/lib/settings/start.ts /app/src/lib/settings/dotenvx.ts /app/src/lib/settings/rules.ts ./

    ENV PATH="/start/node_modules/.bin:$PATH"
    # No calls home from the Prisma CLI
    ENV CHECKPOINT_DISABLE=1

    USER nextjs

    EXPOSE 3000

    ENV PORT=3000

    CMD ["node", "/start/start.ts"]
