import { randomUUID } from 'node:crypto';
import { expect, it } from 'vitest';
import { S3StorageService } from '../src/storage/storage.service.js';

const endpoint = process.env.TEST_S3_ENDPOINT ?? 'http://localhost:9000';

it('limits a signed upload to its type and size, and gives a link to read it', async () => {
  const storage = new S3StorageService({
    S3_ENDPOINT: endpoint,
    S3_REGION: 'us-east-1',
    S3_BUCKET: 'sportex-test',
    S3_ACCESS_KEY: 'sportex',
    S3_SECRET_KEY: 'sportex-secret',
  });
  await storage.createBucket();
  await storage.createBucket();
  const key = `test/${randomUUID()}`;
  const upload = async (bytes: number, contentType: string) => {
    const { url, fields } = await storage.uploadTarget(key, 'image/png', 1000);
    const form = new FormData();
    for (const [name, value] of Object.entries({ ...fields, 'Content-Type': contentType })) {
      form.append(name, value);
    }
    form.append('file', new Blob([new Uint8Array(bytes)], { type: contentType }), 'photo');
    return (await fetch(url, { method: 'POST', body: form })).ok;
  };
  expect(await storage.find(key)).toBeNull();
  expect(await upload(2000, 'image/png')).toBe(false);
  expect(await upload(10, 'text/html')).toBe(false);
  expect(await storage.find(key)).toBeNull();
  expect(await upload(10, 'image/png')).toBe(true);
  expect(await storage.find(key)).toEqual({ size: 10, contentType: 'image/png' });
  const link = await storage.url(key);
  expect((await fetch(link)).status).toBe(200);
  expect((await fetch(link.split('?')[0] as string)).ok).toBe(false);
  await storage.remove(key);
  expect(await storage.find(key)).toBeNull();
});
