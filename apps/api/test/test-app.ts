import 'reflect-metadata';
import type { Type } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { configureApp } from '../src/app.js';
import { AppModule } from '../src/app.module.js';
import { loadConfig } from '../src/config.js';
import { type Email, EmailService } from '../src/email/email.service.js';
import { type PushMessage, PushService } from '../src/notifications/push.service.js';
import { type StoredFile, StorageService } from '../src/storage/storage.service.js';

export const testEnv = {
  NODE_ENV: 'test',
  JWT_SECRET: 'test-secret-that-is-long-enough-to-pass',
  SMTP_URL: 'smtp://localhost:1',
  APP_URL: 'https://app.test',
  API_URL: 'https://api.test',
  // Lets a test choose its address with X-Forwarded-For, so rate limits do not mix.
  TRUST_PROXY: '1',
  S3_ACCESS_KEY: 'test',
  S3_SECRET_KEY: 'test',
};

/** Keeps files in memory. `S3StorageService` has its own test. */
export class FakeStorage extends StorageService {
  readonly files = new Map<string, StoredFile>();

  async uploadTarget(key: string, contentType: string) {
    return { url: 'https://files.test', fields: { 'Content-Type': contentType }, key };
  }
  async find(key: string) {
    return this.files.get(key) ?? null;
  }
  /** The content, for tests in which it matters. */
  readonly contents = new Map<string, Uint8Array>();
  async read(key: string) {
    return this.contents.get(key) ?? new Uint8Array();
  }
  async url(key: string) {
    return `https://files.test/${key}`;
  }
  async remove(key: string) {
    this.files.delete(key);
  }
}

/** The real app on the test database. Emails are collected instead of sent. */
export async function startApp(controllers: Type[] = [], env: Record<string, string> = {}) {
  const config = loadConfig({
    ...testEnv,
    ...env,
    DATABASE_URL: process.env.TEST_DATABASE_URL,
  });
  const emails: Email[] = [];
  const pushes: PushMessage[] = [];
  const files = new FakeStorage();
  const module = await Test.createTestingModule({
    imports: [AppModule.register(config)],
    controllers,
  })
    .overrideProvider(EmailService)
    .useValue({ send: async (email: Email) => void emails.push(email) })
    .overrideProvider(PushService)
    .useValue({
      send: async (messages: PushMessage[]) => {
        pushes.push(...messages);
        return [];
      },
    })
    .overrideProvider(StorageService)
    .useValue(files)
    .compile();
  const app = configureApp(module.createNestApplication<NestExpressApplication>(), config);
  await app.init();
  return { app, emails, files, pushes };
}
