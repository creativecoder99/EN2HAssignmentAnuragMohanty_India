# Base image
FROM node:20-alpine AS base

# Install dependencies only when needed
FROM base AS dependencies
WORKDIR /usr/src/app
COPY package*.json ./
RUN npm ci

# Development image
FROM base AS development
WORKDIR /usr/src/app
COPY package*.json ./
RUN npm install
COPY . .
EXPOSE 3000
CMD ["npm", "run", "start:dev"]

# Build image
FROM base AS builder
WORKDIR /usr/src/app
COPY package*.json ./
COPY --from=dependencies /usr/src/app/node_modules ./node_modules
COPY . .
RUN npm run build
RUN npm prune --production

# Production image
FROM base AS production
WORKDIR /usr/src/app
ENV NODE_ENV=production
COPY --from=builder /usr/src/app/package*.json ./
COPY --from=builder /usr/src/app/node_modules ./node_modules
COPY --from=builder /usr/src/app/dist ./dist

EXPOSE 3000
CMD ["node", "dist/main"]
