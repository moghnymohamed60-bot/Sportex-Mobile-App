import { type DynamicModule, type ExecutionContext, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AdminController } from './admin/admin.controller.js';
import { FacilitiesService } from './admin/facilities.service.js';
import { OverviewService } from './admin/overview.service.js';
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
import { ClamAvScanner, DemoScanner, FileScanner } from './documents/file-scanner.js';
import { AttendanceService } from './coach/attendance.service.js';
import { CoachContext } from './coach/coach-context.js';
import { CoachController } from './coach/coach.controller.js';
import { PlanService } from './coach/plan.service.js';
import { PlayersService } from './coach/players.service.js';
import { ResultsService } from './coach/results.service.js';
import { EmailService, FileEmailService, SmtpEmailService } from './email/email.service.js';
import { FamilyController } from './family/family.controller.js';
import { FamilyService } from './family/family.service.js';
import { HealthController } from './health/health.controller.js';
import { DoctorService } from './medical/doctor.service.js';
import { DoctorController, RecoveryController } from './medical/medical.controller.js';
import { MedicalNotices } from './medical/medical-notices.js';
import { RecoveryService } from './medical/recovery.service.js';
import { AccountService } from './member/account.service.js';
import { ExportService } from './member/export.service.js';
import { HomeService } from './member/home.service.js';
import { MemberContext } from './member/member-context.js';
import { MemberController, NewsController } from './member/member.controller.js';
import { NewsService } from './member/news.service.js';
import { TrainingService } from './member/training.service.js';
import {
  MembershipAdminController,
  MembershipController,
} from './membership/membership.controller.js';
import { MembershipService } from './membership/membership.service.js';
import { SwitchService } from './membership/switch.service.js';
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
import { RegistrationReviewController, SportsController } from './sports/sports.controller.js';
import { SportsService } from './sports/sports.service.js';
import { createStorage } from './storage/create-storage.js';
import { FilesController } from './storage/files.controller.js';
import { StorageService } from './storage/storage.service.js';
import { CONFIG } from './tokens.js';
import { TripsController } from './trips/trips.controller.js';
import { TripsService } from './trips/trips.service.js';
import {
  GateController,
  PassPageController,
  VisitorReviewController,
  VisitorsController,
} from './visitors/visitors.controller.js';
import { VisitorsService } from './visitors/visitors.service.js';

function membershipOf(context: ExecutionContext) {
  const { body } = context.switchToHttp().getRequest<{ body?: Record<string, unknown> }>();
  // `number` is what the family search calls it. That search is for people who are logged in.
  const number = body?.membershipNo ?? body?.number;
  return number && `${body?.clubId ?? 'family'}:${String(number).trim()}`;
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
        SportsController,
        RegistrationReviewController,
        FamilyController,
        MembershipController,
        MembershipAdminController,
        VisitorsController,
        VisitorReviewController,
        GateController,
        PassPageController,
        TripsController,
        CoachController,
        DoctorController,
        RecoveryController,
        AdminController,
        // Before the payment routes, so that the demo page is found first.
        ...(paymob ? [] : [DemoPaymentController]),
        PaymentsController,
        ...(config.STORAGE_DIR ? [FilesController] : []),
      ],
      providers: [
        { provide: CONFIG, useValue: config },
        { provide: APP_GUARD, useClass: ThrottlerGuard },
        { provide: APP_GUARD, useClass: AccessGuard },
        {
          provide: EmailService,
          useFactory: () =>
            config.MAIL_DIR ? new FileEmailService(config.MAIL_DIR) : new SmtpEmailService(config),
        },
        { provide: StorageService, useFactory: () => createStorage(config) },
        {
          provide: FileScanner,
          useFactory: () =>
            config.CLAMAV_URL ? new ClamAvScanner(config.CLAMAV_URL) : new DemoScanner(),
        },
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
        SportsService,
        FamilyService,
        MembershipService,
        SwitchService,
        VisitorsService,
        TripsService,
        CoachContext,
        PlanService,
        AttendanceService,
        PlayersService,
        ResultsService,
        MedicalNotices,
        DoctorService,
        RecoveryService,
        ExportService,
        OverviewService,
        FacilitiesService,
      ],
    };
  }
}
