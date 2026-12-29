import { Inject, Injectable } from '@nestjs/common';
import { ageOn, todayIn } from '@sportex/shared';
import { Clock } from '../common/clock.js';
import type { NotificationType } from '../generated/prisma/client.js';
import { isoDay } from '../member/member-context.js';
import { NotifierService } from '../notifications/notifier.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

/** Tells the people around a case. A notice can show on a locked phone, so none names an injury. */
@Injectable()
export class MedicalNotices {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(NotifierService) private readonly notifier: NotifierService,
    @Inject(Clock) private readonly clock: Clock,
  ) {}

  /** The player, and the parents of a player under 18. */
  async tellPlayer(
    clubId: string,
    memberId: string,
    text: {
      type: NotificationType;
      title: string;
      /** For a parent, with the player's name. */
      parentTitle: (name: string) => string;
      body: string;
    },
  ) {
    const db = this.prisma.forClub(clubId);
    const [club, member] = await Promise.all([
      this.prisma.unscoped.club.findUniqueOrThrow({ where: { id: clubId } }),
      db.member.findFirstOrThrow({ where: { id: memberId } }),
    ]);
    const { type, title, parentTitle, body } = text;
    if (member.userId) {
      await this.notifier.send({
        clubId,
        userId: member.userId,
        type,
        title,
        body,
        deepLink: `/recovery?member=${memberId}`,
      });
    }
    if (ageOn(todayIn(club.timezone, this.clock.now()), isoDay(member.birthDate)) >= 18) return;
    const parents = await db.familyLink.findMany({
      where: { memberId, relation: { in: ['SON', 'DAUGHTER'] }, owner: { deletedAt: null } },
      include: { owner: true },
    });
    for (const { owner } of parents) {
      if (!owner.userId) continue;
      await this.notifier.send({
        clubId,
        userId: owner.userId,
        type,
        title: parentTitle(member.fullName),
        body,
        deepLink: `/recovery?member=${memberId}`,
      });
    }
  }

  /** The coach hears only whether the player may train. */
  async tellCoaches(clubId: string, memberId: string, cleared: boolean) {
    const players = await this.prisma.forClub(clubId).teamPlayer.findMany({
      where: { memberId, leftOn: null, team: { deletedAt: null, coachId: { not: null } } },
      include: { member: true, team: { include: { coach: true } } },
    });
    for (const { id, member, team } of players) {
      if (!team.coach) continue;
      await this.notifier.send({
        clubId,
        userId: team.coach.userId,
        type: 'MEDICAL',
        title: cleared
          ? `${member.fullName} is cleared to train`
          : `${member.fullName} is on medical hold`,
        body: cleared ? 'The doctor cleared this player' : 'No training until the doctor says so',
        deepLink: `/coach/players/${id}`,
      });
    }
  }

  async tellDoctors(clubId: string, title: string, body: string, caseId: string) {
    const doctors = await this.prisma.forClub(clubId).staff.findMany({
      where: { role: 'DOCTOR', deletedAt: null },
      select: { userId: true },
    });
    for (const { userId } of doctors) {
      await this.notifier.send({
        clubId,
        userId,
        type: 'MEDICAL',
        title,
        body,
        deepLink: `/doctor/cases/${caseId}`,
      });
    }
  }
}
