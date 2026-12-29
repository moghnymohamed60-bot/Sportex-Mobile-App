import { type DynamicModule, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AccessGuard } from './auth/access.js';
import { AuthController } from './auth/auth.controller.js';
import { AuthService } from './auth/auth.service.js';
import type { Config } from './config.js';
import { EmailService, SmtpEmailService } from './email/email.service.js';
import { HealthController } from './health/health.controller.js';
import { PrismaService } from './prisma/prisma.service.js';
import { CONFIG } from './tokens.js';

@Module({})
export class AppModule {
  static register(config: Config): DynamicModule {
    return {
      module: AppModule,
      imports: [
        JwtModule.register({
          secret: config.JWT_SECRET,
          signOptions: { algorithm: 'HS256', expiresIn: '15m' },
          verifyOptions: { algorithms: ['HS256'] },
        }),
        // Counts live in memory, so each API process has its own.
        ThrottlerModule.forRoot({
          throttlers: [{ limit: 300, ttl: 60_000 }],
          errorMessage: 'Too many requests. Please wait a moment and try again.',
        }),
      ],
      controllers: [HealthController, AuthController],
      providers: [
        { provide: CONFIG, useValue: config },
        { provide: APP_GUARD, useClass: ThrottlerGuard },
        { provide: APP_GUARD, useClass: AccessGuard },
        { provide: EmailService, useClass: SmtpEmailService },
        PrismaService,
        AuthService,
      ],
    };
  }
}
