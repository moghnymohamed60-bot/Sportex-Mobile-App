import { createPrismaClient } from '../src/prisma/client.js';

/**
 * Gives this test file its own empty copy of the migrated database, so that files can
 * run at the same time and in any order without seeing each other's rows.
 */
const template = new URL(process.env.TEST_DATABASE_URL as string);
const source = template.pathname.slice(1);
const copy = `${source}_${process.env.VITEST_POOL_ID}_${Date.now()}`;
const url = new URL(template);
url.pathname = `/${copy}`;

const from = createPrismaClient(template.href);
await from.$executeRawUnsafe(`CREATE DATABASE \`${copy}\``);
const tables = await from.$queryRawUnsafe<{ name: string }[]>(
  'SELECT table_name AS name FROM information_schema.tables WHERE table_schema = ?',
  source,
);
const statements = await Promise.all(
  tables.map(async ({ name }) => {
    const rows = await from.$queryRawUnsafe<{ 'Create Table': string }[]>(
      `SHOW CREATE TABLE \`${name}\``,
    );
    return rows[0]?.['Create Table'] as string;
  }),
);
await from.$disconnect();

const to = createPrismaClient(url.href);
await to.$transaction(
  async (tx) => {
    // The tables point at each other, so they can't be created in a valid order.
    await tx.$executeRawUnsafe('SET FOREIGN_KEY_CHECKS = 0');
    for (const statement of statements) await tx.$executeRawUnsafe(statement);
    await tx.$executeRawUnsafe('SET FOREIGN_KEY_CHECKS = 1');
  },
  { timeout: 30_000 },
);
await to.$disconnect();
process.env.TEST_DATABASE_URL = url.href;
