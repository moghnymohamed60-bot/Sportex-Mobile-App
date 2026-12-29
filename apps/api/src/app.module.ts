import { type DynamicModule, type ExecutionContext, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AccessGuard } from './auth/access.js';
import { AuthController } from './auth/auth.controller.js';
import { AuthService } from './auth/auth.service.js';
import { OtpService } from './auth/otp.service.js';
import { SignupController } from './auth/signup.controller.js';
import { SignupService } from './auth/signup.service.js';
import { Clock } from './common/clock.js';
import { BookingsController } from './bookings/bookings.controller.js';
import { BookingsService } from './bookings/bookings.service.js';
import { paymobConfig, type Config } from './config.js';
import { EmailService, SmtpEmailService } from './email/email.service.js';
import { HealthController } from './health/health.controller.js';
import { AccountService } from './member/account.service.js';
import { HomeService } from './member/home.service.js';
import { MemberContext } from './member/member-context.js';
import { MemberController, NewsController } from './member/member.controller.js';
import { NewsService } from './member/news.service.js';
import { TrainingService } from './member/training.service.js';
import { NotifierService } from './notifications/notifier.service.js';
import { PushTokenController } from './notifications/push-token.controller.js';
import { ExpoPushService, PushService } from './notifications/push.service.js';
import { DemoPaymentController } from './payments/demo.controller.js';
import { MockPaymentProvider } from './payments/mock.provider.js';
import { PaymentProvider } from './payments/payment-provider.js';
import { PaymentsController } from './payments/payments.controller.js';
import { PaymentsService } from './payments/payments.service.js';
import { PaymobProvider } from './payments/paymob.provider.js';
import { PrismaService } from './prisma/prisma.service.js';
import { S3StorageService, StorageService } from './storage/storage.service.js';
import { CONFIG } from './tokens.js';

function membershipOf(context: ExecutionContext) {
  const { body } = context.switchToHttp().getRequest<{ body?: Record<string, unknown> }>();
  return body?.membershipNo && `${body.clubId}:${String(body.membershipNo).trim()}`;
}

@Module({})
export class AppModule {
  static register(config: Config): DynamicModule {
    const paymob = config.PAYMENT_PROVIDER === 'paymob' ? paymobConfig(config) : null;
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
          throttlers: [
            { limit: 300, ttl: 60_000 },
            // Stops guessing one member's birth date from many addresses.
            {
              name: 'member',
              limit: 10,
              ttl: 60 * 60_000,
              skipIf: (context) => !membershipOf(context),
              getTracker: (_request, context) => String(membershipOf(context)),
            },
          ],
          errorMessage: 'Too many requests. Please wait a moment and try again.',
        }),
      ],
      controllers: [
        HealthController,
        AuthController,
        SignupController,
        MemberController,
        NewsController,
        PushTokenController,
        BookingsController,
        // Before the payment routes, so that the demo page is found first.
        ...(paymob ? [] : [DemoPaymentController]),
        PaymentsController,
      ],
      providers: [
        { provide: CONFIG, useValue: config },
        { provide: APP_GUARD, useClass: ThrottlerGuard },
        { provide: APP_GUARD, useClass: AccessGuard },
        { provide: EmailService, useClass: SmtpEmailService },
        { provide: StorageService, useFactory: () => new S3StorageService(config) },
        { provide: PushService, useClass: ExpoPushService },
        {
          provide: PaymentProvider,
          useFactory: () =>
            paymob
              ? new PaymobProvider(paymob)
              : new MockPaymentProvider(config.JWT_SECRET, config.API_URL),
        },
        Clock,
        PrismaService,
        OtpService,
        AuthService,
        SignupService,
        MemberContext,
        NewsService,
        HomeService,
        TrainingService,
        AccountService,
        NotifierService,
        PaymentsService,
        BookingsService,
      ],
    };
  }
}
