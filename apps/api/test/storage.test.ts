import { randomUUID } from 'node:crypto';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { configureApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';
import { FileEmailService } from '../src/email/email.service.js';
import { FilesController } from '../src/storage/files.controller.js';
import { LocalStorageService } from '../src/storage/local-storage.service.js';
import { S3StorageService, StorageService } from '../src/storage/storage.service.js';
import { testEnv } from './test-app.js';

const endpoint = process.env.TEST_S3_ENDPOINT ?? 'http://localhost:9000';
// Someone who works with XAMPP has no storage server. GitHub must always run this test.
const noServer =
  !process.env.CI && !process.env.TEST_S3_ENDPOINT && !(await fetch(endpoint).catch(() => null));

let folder: string;
let app: NestExpressApplication;
let local: LocalStorageService;
beforeAll(async () => {
  folder = await mkdtemp(path.join(tmpdir(), 'sportex-'));
  const config = { ...loadConfig({ ...testEnv, DATABASE_URL: 'mysql://a@b/c' }) };
  const settings = { API_URL: '', JWT_SECRET: config.JWT_SECRET, STORAGE_DIR: folder };
  local = new LocalStorageService(settings);
  const module = await Test.createTestingModule({
    controllers: [FilesController],
    providers: [{ provide: StorageService, useValue: local }],
  }).compile();
  app = configureApp(module.createNestApplication<NestExpressApplication>(), config);
  await app.listen(0, '127.0.0.1');
  settings.API_URL = `http://127.0.0.1:${(app.getHttpServer().address() as AddressInfo).port}`;
});
afterAll(async () => {
  await app.close();
  await rm(folder, { recursive: true });
});

async function send(
  storage: StorageService,
  key: string,
  bytes: number,
  changes: Record<string, string> = {},
) {
  const { url, fields } = await storage.uploadTarget(key, 'image/png', 1000);
  const form = new FormData();
  for (const [name, value] of Object.entries({ ...fields, ...changes })) form.append(name, value);
  form.append('file', new Blob([new Uint8Array(bytes)], { type: 'image/png' }), 'photo');
  return (await fetch(url, { method: 'POST', body: form })).ok;
}

async function check(storage: StorageService) {
  const key = `test/${randomUUID()}`;
  expect(await storage.find(key)).toBeNull();
  expect(await send(storage, key, 2000)).toBe(false);
  expect(await send(storage, key, 0)).toBe(false);
  expect(await send(storage, key, 10, { 'Content-Type': 'text/html' })).toBe(false);
  expect(await storage.find(key)).toBeNull();
  expect(await send(storage, key, 10)).toBe(true);
  expect(await storage.find(key)).toEqual({ size: 10, contentType: 'image/png' });
  expect((await storage.read(key)).length).toBe(10);
  const link = await storage.url(key);
  const answer = await fetch(link);
  expect(answer.status).toBe(200);
  expect(answer.headers.get('content-type')).toBe('image/png');
  expect((await fetch(link.split('?')[0] as string)).ok).toBe(false);
  await storage.remove(key);
  expect(await storage.find(key)).toBeNull();
}

it.skipIf(noServer)(
  'limits a signed S3 upload to its type and size, and gives a link',
  async () => {
    const storage = new S3StorageService({
      S3_ENDPOINT: endpoint,
      S3_REGION: 'us-east-1',
      S3_BUCKET: 'sportex-test',
      S3_ACCESS_KEY: 'sportex',
      S3_SECRET_KEY: 'sportex-secret',
    });
    await storage.createBucket();
    await storage.createBucket();
    await check(storage);
  },
);

it('gives files in a folder the same limits', () => check(local));

it('refuses changed and old permissions for files in a folder', async () => {
  const key = `test/${randomUUID()}`;
  expect(await send(local, key, 10, { key: '../../outside' })).toBe(false);
  expect(await send(local, key, 2000, { maxBytes: '5000' })).toBe(false);
  expect(await send(local, key, 10, { expires: '9999999999' })).toBe(false);
  expect(await send(local, key, 10)).toBe(true);

  const link = new URL(await local.url(key));
  const other = new URL(link);
  other.searchParams.set('key', 'test/other');
  expect((await fetch(other)).status).toBe(403);

  const old = await local.uploadTarget(key, 'image/png', 1000);
  vi.useFakeTimers({ now: Date.now() + 3 * 60 * 60 * 1000, toFake: ['Date'] });
  try {
    expect(await local.accept(old.fields, new Uint8Array(10))).toBe(false);
    expect((await fetch(link)).status).toBe(403);
  } finally {
    vi.useRealTimers();
  }
});

it('keeps every key inside the folder', async () => {
  await local.put('../../outside', new Uint8Array(3), 'image/png');
  expect(await local.find('../../outside')).toEqual({ size: 3, contentType: 'image/png' });
  expect(await readdir(folder)).toContain(`file-${encodeURIComponent('../../outside')}`);
});

it('writes an email to a file', async () => {
  const mail = path.join(folder, 'mail');
  await new FileEmailService(mail).send({ to: 'a/b@example.com', subject: 'Code', text: '123456' });
  const [name = ''] = await readdir(mail);
  expect(await readFile(path.join(mail, name), 'utf8')).toBe(
    'To: a/b@example.com\nSubject: Code\n\n123456\n',
  );
});
