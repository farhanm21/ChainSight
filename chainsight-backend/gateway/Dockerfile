FROM node:20-alpine AS base
WORKDIR /app
RUN addgroup -g 1001 -S nodejs && adduser -S nodejs -u 1001
FROM base AS deps
COPY package*.json ./
RUN npm ci --only=production
FROM base AS runner
COPY --from=deps /app/node_modules ./node_modules
COPY . .
USER nodejs
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost:8080/health || exit 1
CMD ["node", "index.js"]
