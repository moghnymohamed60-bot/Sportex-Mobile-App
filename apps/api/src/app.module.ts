import { type DynamicModule, Module } from '@nestjs/common';
import type { Config } from './config.js';
import { HealthController } from './health/health.controller.js';
import { PrismaService } from './prisma/prisma.service.js';
import { CONFIG } from './tokens.js';

@Module({})
export class AppModule {
  static register(config: Config): DynamicModule {
    return {
      module: AppModule,
      controllers: [HealthController],
      providers: [{ provide: CONFIG, useValue: config }, PrismaService],
    };
  }
}
