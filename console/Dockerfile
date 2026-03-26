FROM node:22-alpine AS deps

WORKDIR /app/console

COPY console/package.json console/package-lock.json ./
RUN npm ci

FROM node:22-alpine AS builder

WORKDIR /app

COPY --from=deps /app/console/node_modules ./console/node_modules
COPY console ./console
COPY README.md ./README.md
COPY docs ./docs

WORKDIR /app/console

RUN npm run build

FROM node:22-alpine AS runner

ENV NODE_ENV=production \
    PORT=3000 \
    HOSTNAME=0.0.0.0

WORKDIR /app/console

RUN addgroup -S appgroup && adduser -S appuser -G appgroup

COPY --from=deps /app/console/node_modules ./node_modules
COPY --from=builder /app/console/.next ./.next
COPY --from=builder /app/console/public ./public
COPY --from=builder /app/console/package.json ./package.json
COPY --from=builder /app/README.md /app/README.md
COPY --from=builder /app/docs /app/docs

USER appuser

EXPOSE 3000

CMD ["npm", "run", "start"]
