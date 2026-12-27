import { getEnv } from './config/env.js';
import { disconnectPrisma } from './config/prisma.js';
import { createApp } from './app.js';

const env = getEnv();
const app = createApp();

const server = app.listen(env.PORT, () => {
  console.log(`Sweety API listening on port ${env.PORT} (${env.NODE_ENV})`);
});

server.on('error', (err) => {
  console.error(`Failed to start Sweety API on port ${env.PORT}: ${err.message}`);
  process.exit(1);
});

async function shutdown(signal) {
  console.log(`Received ${signal}, shutting down gracefully...`);
  server.close(async () => {
    await disconnectPrisma();
    process.exit(0);
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
