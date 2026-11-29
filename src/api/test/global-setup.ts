import { execSync } from 'node:child_process';

// Applies all migrations to the test database once before any test file runs.
export default function globalSetup(): void {
  process.env.DATABASE_URL ??= 'postgresql://wakebuddy:change-me-locally@localhost:5432/wakebuddy_test';
  const dbName = new URL(process.env.DATABASE_URL).pathname.replace('/', '');
  if (!dbName.endsWith('_test')) throw new Error(`Refusing to migrate non-test database "${dbName}".`);
  execSync('npx prisma migrate deploy', { stdio: 'inherit', env: process.env });
}
