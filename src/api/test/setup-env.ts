// Test configuration. Values come from the environment (CI sets them); the defaults match docker-compose.
process.env.DATABASE_URL ??= 'postgresql://wakebuddy:change-me-locally@localhost:5432/wakebuddy_test';
process.env.JWT_SECRET ??= 'test-only-secret-0123456789abcdef0123456789';

// Integration tests truncate every table, so refuse to run against anything that is not a test database.
const dbName = new URL(process.env.DATABASE_URL).pathname.replace('/', '');
if (!dbName.endsWith('_test')) {
  throw new Error(`Refusing to run tests against database "${dbName}": the name must end with "_test".`);
}
