import crypto from 'node:crypto';

export function buildUniqueUser(prefix = 'patient') {
  const suffix = crypto.randomBytes(4).toString('hex');
  return {
    name: `${prefix.charAt(0).toUpperCase() + prefix.slice(1)} Tester`,
    email: `${prefix}-${suffix}@example.com`,
    password: 'E2ePassword123!',
  };
}
