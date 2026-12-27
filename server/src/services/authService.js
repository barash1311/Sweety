import getPrisma from '../config/prisma.js';
import { conflict, unauthorized } from '../utils/errors.js';
import { hashPassword, signAuthToken, verifyPassword } from '../utils/auth.js';

const PUBLIC_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  createdAt: true,
  updatedAt: true,
};

export async function registerUser({ name, email, password }) {
  const prisma = getPrisma();

  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existing) {
    throw conflict('EMAIL_ALREADY_EXISTS', 'An account with this email already exists.');
  }

  const passwordHash = await hashPassword(password);

  try {
    const user = await prisma.user.create({
      data: { name, email, passwordHash, role: 'PATIENT' },
      select: PUBLIC_USER_SELECT,
    });
    const token = signAuthToken(user.id);
    return { user, token };
  } catch (err) {
    if (err?.code === 'P2002') {
      throw conflict('EMAIL_ALREADY_EXISTS', 'An account with this email already exists.');
    }
    throw err;
  }
}

export async function loginUser({ email, password }) {
  const prisma = getPrisma();

  const userRecord = await prisma.user.findUnique({
    where: { email },
    select: {
      ...PUBLIC_USER_SELECT,
      passwordHash: true,
    },
  });

  if (!userRecord) {
    throw unauthorized('INVALID_CREDENTIALS', 'Invalid email or password.');
  }

  const isMatch = await verifyPassword(password, userRecord.passwordHash);
  if (!isMatch) {
    throw unauthorized('INVALID_CREDENTIALS', 'Invalid email or password.');
  }

  const { passwordHash: _passwordHash, ...user } = userRecord;
  const token = signAuthToken(user.id);
  return { user, token };
}

export async function getUserById(userId) {
  const prisma = getPrisma();
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: PUBLIC_USER_SELECT,
  });

  if (!user) {
    throw unauthorized('UNAUTHORIZED', 'Authentication required.');
  }

  return user;
}
