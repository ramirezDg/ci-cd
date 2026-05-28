# syntax=docker/dockerfile:1
FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@9.15.0 --activate
WORKDIR /app
COPY package.json pnpm-lock.yaml ./

FROM base AS dev
RUN pnpm install
COPY . .
EXPOSE 3000
CMD ["node", "--watch", "src/server.js"]

FROM base AS production
RUN pnpm install --prod --frozen-lockfile
COPY . .
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
USER appuser
EXPOSE 3000
CMD ["node", "src/server.js"]
