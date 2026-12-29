import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { configureApp } from './app.js';
import { AppModule } from './app.module.js';
import { loadConfig } from './config.js';

const config = loadConfig();
const app = configureApp(
  await NestFactory.create<NestExpressApplication>(AppModule.register(config)),
  config,
);
await app.listen(config.PORT);
