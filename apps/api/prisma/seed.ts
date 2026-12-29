import { loadConfig } from '../src/config.js';
import { createPrismaClient } from '../src/prisma/client.js';
import { seedDemo } from './seed/seed.js';

const config = loadConfig();
if (config.NODE_ENV === 'production') throw new Error('The demo seed must not run in production.');

const prisma = createPrismaClient(config.DATABASE_URL);
try {
  const created = await seedDemo(prisma, process.env.SEED_PASSWORD ?? 'Sportex#2026');
  console.log(created ? 'Demo club created.' : 'Demo club already exists. Nothing changed.');
} finally {
  await prisma.$disconnect();
}
