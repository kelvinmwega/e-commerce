# =============================================================================
# STAGE 1: Dependencies
# =============================================================================
FROM node:20-alpine AS deps
WORKDIR /app

# Install dependencies needed for node-gyp
RUN apk add --no-cache libc6-compat

# Copy package manifests for all relevant workspaces
COPY package.json package-lock.json ./
COPY apps/frontend/package.json ./apps/frontend/
COPY packages/shared-types/package.json ./packages/shared-types/

# Install all workspace dependencies.
# npm hoists most packages to root node_modules, but may create workspace-specific
# node_modules dirs for packages that can't be hoisted (e.g. peer-dep conflicts).
RUN npm ci --prefer-offline

# =============================================================================
# STAGE 2: Builder
# =============================================================================
FROM node:20-alpine AS builder
WORKDIR /app

# Explicitly add root workspace bin directory to PATH.
# npm workspaces may not add this automatically when running scripts with -w,
# causing "sh: next: not found" if the binary is hoisted to root node_modules.
ENV PATH="/app/node_modules/.bin:${PATH}"

# Copy root node_modules (npm workspaces hoist most deps here).
COPY --from=deps /app/node_modules ./node_modules

# Copy workspace-specific frontend node_modules if npm placed packages there
# instead of hoisting them (e.g. due to peer-dep or version conflicts).
# Uses --mount so the step is a no-op rather than failing when the dir is absent.
RUN --mount=type=bind,from=deps,source=/app/apps/frontend,target=/tmp/deps-fe \
    if [ -d /tmp/deps-fe/node_modules ]; then \
      mkdir -p /app/apps/frontend && \
      cp -a /tmp/deps-fe/node_modules /app/apps/frontend/node_modules; \
    fi

# Copy full source so workspace symlinks in node_modules resolve correctly
COPY . .

# Build shared types first — Next.js transpilePackages depends on this
RUN npm run build -w packages/shared-types

# Declare build arg so CI can pass in the API URL via --build-arg.
# NEXT_PUBLIC_* vars are inlined into the JS bundle at build time,
# so they must be available here — not injected at runtime.
ARG NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL

ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production

# Build Next.js application with standalone output
RUN npm run build -w apps/frontend

# =============================================================================
# STAGE 3: Runner
# =============================================================================
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# Create non-root user (single RUN to minimise layers)
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

# Copy standalone build output with ownership set in-place (avoids a
# separate RUN chown layer which doubles the on-disk cost for these files)
COPY --from=builder --chown=nextjs:nodejs /app/apps/frontend/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/apps/frontend/.next/static ./apps/frontend/.next/static
COPY --from=builder --chown=nextjs:nodejs /app/apps/frontend/public ./apps/frontend/public

USER nextjs

EXPOSE 3000

# Health check for ECS task health monitoring
# start-period aligns with ECS task definition startPeriod — gives Next.js time to initialise
# Uses -q -O /dev/null because Alpine's BusyBox wget does not support --spider or --no-verbose
HEALTHCHECK --interval=30s --timeout=10s --start-period=120s --retries=5 \
  CMD wget -q -O /dev/null http://127.0.0.1:3000/api/health || exit 1

# server.js lives at apps/frontend/server.js inside the standalone output
CMD ["node", "apps/frontend/server.js"]
