import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { createPrismaClient } from '../src/prisma/client.js';

/**
 * Creates a new database for this run from the committed migrations. Every test file
 * copies it (see database-per-file.ts). Afterwards this drops the databases of this
 * run and no other.
 */
export default async function setup() {
  // Only this value: the tests must not depend on the other settings in .env.
  const file = existsSync('.env') ? parseEnv(readFileSync('.env', 'utf8')) : {};
  const server =
    process.env.TEST_DATABASE_URL ??
    file.TEST_DATABASE_URL ??
    'mysql://root:root@localhost:3306/mysql';
  const name = `sportex_test_${Date.now()}_${process.pid}`;
  const url = new URL(server);
  url.pathname = `/${name}`;

  const admin = createPrismaClient(server);
  await admin.$executeRawUnsafe(`CREATE DATABASE \`${name}\``);
  const teardown = async () => {
    const mine = await admin.$queryRawUnsafe<{ name: string }[]>(
      'SELECT schema_name AS name FROM information_schema.schemata WHERE LEFT(schema_name, ?) = ?',
      name.length,
      name,
    );
    for (const database of mine) {
      await admin.$executeRawUnsafe(`DROP DATABASE \`${database.name}\``);
    }
    await admin.$disconnect();
  };
  try {
    // Through a shell, because on Windows pnpm is a script.
    execSync('pnpm exec prisma migrate deploy', {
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
