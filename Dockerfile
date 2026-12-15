FROM node:26-alpine AS base
    RUN npm install -g pnpm@12.29.0

# Install dependencies only when needed
FROM base AS deps
    # Check https://github.com/nodejs/docker-node/tree/b4117f9333da4138b03a546ec926ef50a31506c3#nodealpine to understand why libc6-compat might be needed.
    RUN apk add --no-cache libc6-compat
    WORKDIR /app

    COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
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
    COPY --from=builder /app/mise.toml /app/prisma.config.ts /start/
    COPY --from=builder /app/prisma /start/prisma
    RUN cd /start && npm install --no-save \
      prisma@$(node -p "require('/app/package.json').devDependencies.prisma") \
      dotenv@$(node -p "require('/app/package.json').devDependencies.dotenv") \
      @dotenvx/dotenvx@$(sed -n 's/^dotenvx = "\(.*\)"/\1/p' mise.toml) \
      && npm cache clean --force
    WORKDIR /start
    COPY --from=builder /app/src/lib/settings/start.ts /app/src/lib/settings/dotenvx.ts /app/src/lib/settings/rules.ts /app/src/lib/settings/package.json ./

    ENV PATH="/start/node_modules/.bin:$PATH"
    # No calls home from the Prisma CLI
    ENV CHECKPOINT_DISABLE=1

    USER nextjs

    EXPOSE 3000

    ENV PORT=3000

    CMD ["node", "/start/start.ts"]
