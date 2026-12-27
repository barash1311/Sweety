import { PrismaClient } from '@prisma/client';

export const E2E_DATABASE_URL =
  process.env.E2E_DATABASE_URL || 'postgresql://barashsharma@localhost:5432/sweety_e2e_db';

export function assertE2EDatabase(url = E2E_DATABASE_URL) {
  const parsed = new URL(url);
  const dbName = parsed.pathname.replace(/^\//, '');
  if (!/e2e|test/i.test(dbName)) {
    throw new Error(
      `SAFETY STOP: Refusing destructive E2E cleanup on non-test database "${dbName}".`
    );
  }
}

let prismaInstance = null;

export function getE2EPrisma() {
  assertE2EDatabase(E2E_DATABASE_URL);
  if (!prismaInstance) {
    prismaInstance = new PrismaClient({
      datasources: { db: { url: E2E_DATABASE_URL } },
    });
  }
  return prismaInstance;
}

export async function clearUserByEmail(email) {
  assertE2EDatabase(E2E_DATABASE_URL);
  const prisma = getE2EPrisma();
  await prisma.user.deleteMany({ where: { email: email.toLowerCase() } });
}

export async function disconnectE2EPrisma() {
  if (prismaInstance) {
    await prismaInstance.$disconnect();
    prismaInstance = null;
  }
}
