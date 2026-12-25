# syntax=docker/dockerfile:1

# Keep this version the same as "packageManager" in package.json, which CI reads.
FROM oven/bun:1.5.0-debian AS base
WORKDIR /app
ENV ASTRO_TELEMETRY_DISABLED=1

FROM base AS deps
COPY package.json bun.lock bunfig.toml ./
RUN bun install --frozen-lockfile

FROM deps AS dev
EXPOSE 4321
# --ignore-lock: a lock file left in .astro/ by an old container can match an unrelated PID in this one.
CMD ["sh", "-c", "bun install && bun run dev --host 0.0.0.0 --ignore-lock"]

FROM deps AS build
COPY . .
RUN bun run check && bun run build

# Visual snapshot tests. Keep this version the same as @playwright/test in package.json and the image in ci.yml.
FROM mcr.microsoft.com/playwright:v1.66.1-noble AS visual
WORKDIR /app
ENV ASTRO_TELEMETRY_DISABLED=1
COPY --from=base /usr/local/bin/bun /usr/local/bin/bun

# firebase-tools is a separate admin tool (`make deploy-setup`) and stays on Node.
FROM node:24-bookworm-slim AS firebase
WORKDIR /app
ENV NPM_CONFIG_UPDATE_NOTIFIER=false \
    NPM_CONFIG_FUND=false
RUN npm install -g firebase-tools
ENTRYPOINT ["firebase"]
