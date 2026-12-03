# ---- Stage 1: Install & Build ----
FROM node:22-alpine AS builder
WORKDIR /app

ARG NEXT_PUBLIC_API_URL=https://api.haithem.tech/api/v1
ARG NEXT_PUBLIC_ATTENDANCE_APP_DOWNLOAD_URL=https://humanraising.com/apps/hra-attendance.apk
ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL}
ENV NEXT_PUBLIC_ATTENDANCE_APP_DOWNLOAD_URL=${NEXT_PUBLIC_ATTENDANCE_APP_DOWNLOAD_URL}
ENV NEXT_TELEMETRY_DISABLED=1

COPY package.json package-lock.json ./
RUN npm ci

COPY next.config.ts tsconfig.json eslint.config.mjs ./
COPY public ./public
COPY src ./src
RUN npm run build

# ---- Stage 2: Runtime ----
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000

COPY --from=builder --chown=node:node /app/package.json ./
COPY --from=builder --chown=node:node /app/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/.next ./.next
COPY --from=builder --chown=node:node /app/public ./public
COPY --from=builder --chown=node:node /app/next.config.ts ./

USER node
EXPOSE 3000

HEALTHCHECK --interval=20s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/admin/login').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["npm", "run", "start", "--", "-p", "3000", "-H", "0.0.0.0"]
