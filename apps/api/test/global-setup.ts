import { execFileSync } from 'node:child_process';
import { createPrismaClient } from '../src/prisma/client.js';

/**
 * Creates a new database for this run from the committed migrations, and drops that
 * same database afterwards. It never touches a database that already existed.
 */
export default async function setup() {
  const server = process.env.TEST_DATABASE_URL ?? 'mysql://root:root@localhost:3306/mysql';
  const name = `sportex_test_${Date.now()}_${process.pid}`;
  const url = new URL(server);
  url.pathname = `/${name}`;

  const admin = createPrismaClient(server);
  await admin.$executeRawUnsafe(`CREATE DATABASE \`${name}\``);
  const teardown = async () => {
    await admin.$executeRawUnsafe(`DROP DATABASE \`${name}\``);
    await admin.$disconnect();
  };
  try {
    execFileSync('pnpm', ['exec', 'prisma', 'migrate', 'deploy'], {
      env: { ...process.env, DATABASE_URL: url.href },
      stdio: 'inherit',
    });
  } catch (error) {
    await teardown();
    throw error;
  }
  process.env.TEST_DATABASE_URL = url.href;
  return teardown;
}
