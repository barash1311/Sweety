import getPrisma, { disconnectPrisma } from '../../src/config/prisma.js';

export function assertTestDatabase() {
  const url = process.env.DATABASE_URL || '';
  if (!url) {
    throw new Error('DATABASE_URL is not set for tests.');
  }
  const dbName = new URL(url).pathname.replace(/^\//, '');
  if (!/test/i.test(dbName)) {
    throw new Error(`Refusing destructive cleanup on non-test database "${dbName}".`);
  }
}

export async function clearDatabase() {
  assertTestDatabase();
  const prisma = getPrisma();
  await prisma.reading.deleteMany();
  await prisma.user.deleteMany();
}

export async function closeTestDatabase() {
  await disconnectPrisma();
}
