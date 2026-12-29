import { Controller, Get, type INestApplication } from '@nestjs/common';
import { apiErrorSchema } from '@sportex/shared';
import request from 'supertest';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { z } from 'zod';
import { Public } from '../src/auth/access.js';
import { ApiException } from '../src/common/api-exception.js';
import { ZodPipe } from '../src/common/zod.pipe.js';
import { loadConfig } from '../src/config.js';
import { startApp, testEnv } from './test-app.js';

@Public()
@Controller('fail')
class FailController {
  @Get('business')
  business() {
    throw new ApiException('SLOT_TAKEN', 'This time was just booked.');
  }
  @Get('crash')
  crash() {
    throw new Error('secret detail');
  }
}

let app: INestApplication;
beforeAll(async () => {
  ({ app } = await startApp([FailController]));
});
afterAll(() => app.close());

const get = (path: string) => request(app.getHttpServer()).get(path);

it('reports healthy when the database answers', async () => {
  await get('/api/v1/health').expect(200, { status: 'ok' });
});

it('serves the OpenAPI document', async () => {
  const { body } = await get('/api/docs-json').expect(200);
  expect(Object.keys(body.paths)).toContain('/api/v1/health');
});

it('returns every error in the shared shape', async () => {
  for (const [path, status, code] of [
    ['/api/v1/nothing-here', 404, 'NOT_FOUND'],
    ['/api/v1/fail/business', 409, 'SLOT_TAKEN'],
    ['/api/v1/fail/crash', 500, 'INTERNAL'],
  ] as const) {
    const { body } = await get(path).expect(status);
    expect(apiErrorSchema.parse(body).code).toBe(code);
    expect(JSON.stringify(body)).not.toContain('secret');
  }
});

it('names the invalid fields', () => {
  const pipe = new ZodPipe(z.object({ visitor: z.object({ age: z.number() }) }));
  try {
    pipe.transform({ visitor: { age: 'x' } });
    expect.unreachable();
  } catch (error) {
    expect((error as ApiException).getResponse()).toMatchObject({
      code: 'VALIDATION_FAILED',
      fields: { 'visitor.age': expect.any(String) },
    });
  }
});

it('refuses to start without a MySQL url', () => {
  expect(() => loadConfig({})).toThrow(/DATABASE_URL/);
});

it('refuses the development secret, plain HTTP and demo payments in production', () => {
  const env = {
    ...testEnv,
    NODE_ENV: 'production',
    DATABASE_URL: 'mysql://a:b@db/c',
    PAYMENT_PROVIDER: 'paymob',
    PAYMOB_SECRET_KEY: 'a',
    PAYMOB_PUBLIC_KEY: 'b',
    PAYMOB_HMAC_SECRET: 'c',
    PAYMOB_CARD_INTEGRATION_ID: '1',
    PAYMOB_WALLET_INTEGRATION_ID: '2',
    CLAMAV_URL: 'tcp://scanner:3310',
  };
  expect(() => loadConfig(env)).not.toThrow();
  expect(() => loadConfig({ ...env, JWT_SECRET: `dev-only-${'x'.repeat(30)}` })).toThrow(/JWT/);
  expect(() => loadConfig({ ...env, APP_URL: 'http://app.test' })).toThrow(/APP_URL/);
  expect(() => loadConfig({ ...env, CONSOLE_URL: 'http://console.test' })).toThrow(/CONSOLE_URL/);
  expect(() => loadConfig({ ...env, API_URL: 'http://api.test' })).toThrow(/API_URL/);
  expect(() => loadConfig({ ...env, PAYMENT_PROVIDER: 'mock' })).toThrow(/PAYMENT_PROVIDER/);
  expect(() => loadConfig({ ...env, PAYMOB_HMAC_SECRET: '' })).toThrow(/PAYMENT_PROVIDER/);
  expect(() => loadConfig({ ...env, CLAMAV_URL: undefined })).toThrow(/CLAMAV_URL/);
  expect(() => loadConfig({ ...env, MAIL_DIR: 'mail' })).toThrow(/MAIL_DIR/);
  expect(() => loadConfig({ ...env, STORAGE_DIR: 'files' })).toThrow(/STORAGE_DIR/);
  expect(() => loadConfig({ ...env, DEMO_NOW: '2026-12-05T09:41:00+02:00' })).toThrow(/DEMO_NOW/);
});

it('needs a mail server and a storage, or a folder for each', () => {
  const env = { ...testEnv, DATABASE_URL: 'mysql://a:b@db/c' };
  expect(() => loadConfig({ ...env, SMTP_URL: undefined })).toThrow(/SMTP_URL/);
  expect(() => loadConfig({ ...env, S3_SECRET_KEY: undefined })).toThrow(/S3_ACCESS_KEY/);
  const folders = { MAIL_DIR: 'mail', STORAGE_DIR: 'files' };
  expect(() =>
    loadConfig({ ...env, ...folders, SMTP_URL: undefined, S3_ACCESS_KEY: undefined }),
  ).not.toThrow();
});
