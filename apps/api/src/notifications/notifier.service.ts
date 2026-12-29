import { Inject, Injectable, Logger } from '@nestjs/common';
import type { PushTokenInput } from '@sportex/shared';
import type { Actor } from '../auth/access.js';
import { Clock } from '../common/clock.js';
import type { NotificationType } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { PushService } from './push.service.js';

export interface Notice {
  clubId: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  deepLink?: string;
}

/** The setting that turns the phone alert off. The list in the app always gets the notice. */
const settingFor = {
  TRAINING: 'notifyTraining',
  MATCH: 'notifyTraining',
  ANNOUNCEMENT: 'notifyNews',
  PAYMENT: 'notifyPayments',
} as const satisfies Partial<Record<NotificationType, string>>;

/** Adds a notice to the person's list and sends it to their phones. */
@Injectable()
export class NotifierService {
  private readonly logger = new Logger(NotifierService.name);

  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(PushService) private readonly push: PushService,
    @Inject(Clock) private readonly clock: Clock,
  ) {}

  /** Never fails: what the notice is about has already happened. */
  async send(notice: Notice): Promise<void> {
    try {
      const { userId, type, title, body, deepLink } = notice;
      const db = this.prisma.forClub(notice.clubId);
      await db.notification.create({
        data: { ...notice, createdAt: this.clock.now() },
      });
      const user = await db.user.findFirst({
        where: { id: userId, deletedAt: null },
        include: { pushTokens: true },
      });
      const setting = settingFor[type as keyof typeof settingFor];
      if (!user || (setting && !user[setting]) || user.pushTokens.length === 0) return;
      const dead = await this.push.send(
        user.pushTokens.map(({ token }) => ({ to: token, title, body, data: { deepLink } })),
      );
      if (dead.length) await db.pushToken.deleteMany({ where: { token: { in: dead } } });
    } catch (error) {
      this.logger.error('A notification was not sent', (error as Error).stack);
    }
  }

  /** Tells everybody who runs the club that something waits for them. */
  async sendToAdmins(notice: Omit<Notice, 'userId'>): Promise<void> {
    const admins = await this.prisma
      .forClub(notice.clubId)
      .user.findMany({ where: { role: 'ADMIN', deletedAt: null }, select: { id: true } });
    for (const { id } of admins) await this.send({ ...notice, userId: id });
  }

  async addToken(actor: Actor, { token, platform }: PushTokenInput) {
    // A phone belongs to whoever logged in last, also when that was at another club.
    const owner = { clubId: actor.clubId, userId: actor.userId, platform };
    await this.prisma.unscoped.pushToken.upsert({
      where: { token },
      create: { token, ...owner },
      update: owner,
    });
  }

  async removeToken(actor: Actor, token: string) {
    await this.prisma
      .forClub(actor.clubId)
      .pushToken.deleteMany({ where: { token, userId: actor.userId } });
  }
}
