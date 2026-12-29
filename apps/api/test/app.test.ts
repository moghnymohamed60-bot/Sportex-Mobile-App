import 'reflect-metadata';
import { Controller, Get, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { apiErrorSchema } from '@sportex/shared';
import request from 'supertest';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { z } from 'zod';
import { configureApp } from '../src/app.js';
import { AppModule } from '../src/app.module.js';
import { ApiException } from '../src/common/api-exception.js';
import { ZodPipe } from '../src/common/zod.pipe.js';
import { loadConfig } from '../src/config.js';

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
  const config = loadConfig({ NODE_ENV: 'test', DATABASE_URL: process.env.TEST_DATABASE_URL });
  const module = await Test.createTestingModule({
    imports: [AppModule.register(config)],
    controllers: [FailController],
  }).compile();
  app = await configureApp(module.createNestApplication()).init();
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
