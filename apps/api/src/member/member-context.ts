import { Inject, Injectable } from '@nestjs/common';
import { shortTeamName, type TeamRef } from '@sportex/shared';
import type { Actor } from '../auth/access.js';
import { ApiException } from '../common/api-exception.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

const teamInclude = { team: { include: { sport: true } } } as const;

type Player = Prisma.TeamPlayerGetPayload<{ include: typeof teamInclude }>;

export const teamRef = (player: Player): TeamRef => ({
  id: player.teamId,
  name: `${player.team.sport.name} ${shortTeamName(player.team.name)}`,
  season: player.team.season,
});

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
}

/** The team that was asked for, or the first one. Another person's team is not found. */
export function pickPlayer(players: Player[], teamId: string | undefined): Player | null {
  if (!teamId) return players[0] ?? null;
  const player = players.find((p) => p.teamId === teamId);
  if (!player) throw new ApiException('NOT_FOUND', 'You do not play in this team.');
  return player;
}
