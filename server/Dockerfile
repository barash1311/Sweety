FROM node:22-alpine AS base

WORKDIR /app

COPY package.json package-lock.json ./
COPY server/package.json ./server/package.json
COPY client/package.json ./client/package.json

RUN npm ci --omit=dev --workspace=server

COPY server/prisma ./server/prisma
COPY server/src ./server/src

RUN npx --workspace=server prisma generate

WORKDIR /app/server

EXPOSE 5000

CMD ["sh", "-c", "npx prisma migrate deploy && node src/server.js"]
