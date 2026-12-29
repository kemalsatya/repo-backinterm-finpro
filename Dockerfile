FROM oven/bun:1-alpine AS base
WORKDIR /app

COPY package.json bun.lock ./

FROM base AS tools
RUN bun install --frozen-lockfile
COPY . .
CMD ["bun", "run", "db:seed"]

FROM base AS production
RUN bun install --frozen-lockfile --production
COPY --chown=bun:bun . .
ENV NODE_ENV=production
ENV PORT=8500

USER bun

EXPOSE 8500

CMD ["bun", "run", "src/server.ts"]
