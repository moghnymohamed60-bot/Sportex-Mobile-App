import { Inject, Injectable } from '@nestjs/common';
import { ageOn, shortTeamName, type TeamRef } from '@sportex/shared';
import type { Actor } from '../auth/access.js';
import { ApiException } from '../common/api-exception.js';
import type { FamilyRelation, Member, Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

const teamInclude = { team: { include: { sport: true } } } as const;

type Player = Prisma.TeamPlayerGetPayload<{ include: typeof teamInclude }>;

export const teamRef = (player: Pick<Player, 'teamId' | 'team'>): TeamRef => ({
  id: player.teamId,
  name: `${player.team.sport.name} ${shortTeamName(player.team.name)}`,
  season: player.team.season,
});

/** The calendar day of a date column. */
export const isoDay = (date: Date) => date.toISOString().slice(0, 10);

/** Finds the member behind a login, and the teams they play in now. */
@Injectable()
export class MemberContext {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async load(actor: Actor) {
    const db = this.prisma.forClub(actor.clubId);
    const [club, member] = await Promise.all([
      this.prisma.unscoped.club.findUniqueOrThrow({ where: { id: actor.clubId } }),
      db.member.findFirst({ where: { userId: actor.userId, deletedAt: null } }),
    ]);
    if (!member) throw new ApiException('NOT_FOUND', 'This login has no member record.');
    const players = await db.teamPlayer.findMany({
      where: { memberId: member.id, leftOn: null, team: { deletedAt: null } },
      include: teamInclude,
      orderBy: [{ joinedOn: 'asc' }, { id: 'asc' }],
    });
    return { db, club, member, players, teams: players.map(teamRef) };
  }

  /** The member first, then the family linked to them. These are the people they may act for. */
  async circle(actor: Actor) {
    const { db, club, member } = await this.load(actor);
    const links = await db.familyLink.findMany({
      where: { ownerId: member.id, member: { deletedAt: null } },
      include: { member: true },
      orderBy: { id: 'asc' },
    });
    const people: { member: Member; relation: FamilyRelation | null }[] = [
      { member, relation: null },
      ...links.map((link) => ({ member: link.member, relation: link.relation })),
    ];
    return { db, club, member, people };
  }

  /** The member, then their children under 18. A brother, sister or spouse is not included. */
  async wards(actor: Actor, today: string): Promise<Member[]> {
    const { people } = await this.circle(actor);
    return people
      .filter(
        ({ member, relation }) =>
          relation === null ||
          ((relation === 'SON' || relation === 'DAUGHTER') &&
            ageOn(today, isoDay(member.birthDate)) < 18),
      )
      .map(({ member }) => member);
  }

  /** Who a payment page is for. */
  async customer(actor: Actor) {
    const user = await this.prisma
      .forClub(actor.clubId)
      .user.findUniqueOrThrow({ where: { id: actor.userId }, include: { member: true } });
    return { fullName: user.member?.fullName ?? '', email: user.email };
  }
}

/** The team that was asked for, or the first one. Another person's team is not found. */
export function pickPlayer(players: Player[], teamId: string | undefined): Player | null {
  if (!teamId) return players[0] ?? null;
  const player = players.find((p) => p.teamId === teamId);
  if (!player) throw new ApiException('NOT_FOUND', 'You do not play in this team.');
  return player;
}
