import { readFile } from 'node:fs/promises';
import { loadConfig } from '../src/config.js';
import { createPrismaClient } from '../src/prisma/client.js';
import { createStorage } from '../src/storage/create-storage.js';
import { S3StorageService } from '../src/storage/storage.service.js';
import { photos } from './seed/photos.js';
import { seedDemo, imageKey } from './seed/seed.js';

const config = loadConfig();
if (config.NODE_ENV === 'production') throw new Error('The demo seed must not run in production.');

const storage = createStorage(config);
if (storage instanceof S3StorageService) await storage.createBucket();
for (const image of Object.keys(photos)) {
  // The command runs in apps/api, also after the build moved this file to dist.
  const file = await readFile(`prisma/seed/images/${image}.webp`);
  await storage.put(imageKey(image), file, 'image/webp');
}

const prisma = createPrismaClient(config.DATABASE_URL);
try {
  const created = await seedDemo(prisma, process.env.SEED_PASSWORD ?? 'Sportex#2026');
  console.log(
    created ? 'Demo club created.' : 'Demo club already exists. Only missing photos were added.',
  );
} finally {
  await prisma.$disconnect();
}
