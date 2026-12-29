import 'reflect-metadata';
import type { Type } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { configureApp } from '../src/app.js';
import { AppModule } from '../src/app.module.js';
import { loadConfig } from '../src/config.js';
import { type Email, EmailService } from '../src/email/email.service.js';

export const testEnv = {
  NODE_ENV: 'test',
  JWT_SECRET: 'test-secret-that-is-long-enough-to-pass',
  SMTP_URL: 'smtp://localhost:1',
  APP_URL: 'https://app.test',
  // Lets a test choose its address with X-Forwarded-For, so rate limits do not mix.
  TRUST_PROXY: '1',
};

/** The real app on the test database. Emails are collected instead of sent. */
export async function startApp(controllers: Type[] = []) {
  const config = loadConfig({ ...testEnv, DATABASE_URL: process.env.TEST_DATABASE_URL });
  const emails: Email[] = [];
  const module = await Test.createTestingModule({
    imports: [AppModule.register(config)],
    controllers,
  })
    .overrideProvider(EmailService)
    .useValue({ send: async (email: Email) => void emails.push(email) })
    .compile();
  const app = configureApp(module.createNestApplication<NestExpressApplication>(), config);
  await app.init();
  return { app, emails };
}
