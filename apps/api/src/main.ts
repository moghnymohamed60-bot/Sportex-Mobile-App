import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { configureApp } from './app.js';
import { AppModule } from './app.module.js';
import { loadConfig } from './config.js';

const config = loadConfig();
const app = configureApp(await NestFactory.create(AppModule.register(config)));
await app.listen(config.PORT);
