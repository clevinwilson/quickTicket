# syntax=docker/dockerfile:1

# Runs TypeScript directly via Node's native type stripping (no build step).
# No HTTP server, so no PORT / EXPOSE.
ARG NODE_VERSION=24-alpine

# --- runtime --------------------------------------------------------------
FROM node:${NODE_VERSION} AS runtime
ENV NODE_ENV=production
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY src ./src

USER node

CMD ["node", "src/index.ts"]


# --- dev: hot-reload target used by Tilt ----------------------------------
FROM node:${NODE_VERSION} AS dev
ENV NODE_ENV=development
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY src ./src

CMD ["node", "--watch", "src/index.ts"]
