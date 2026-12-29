import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { seedDemo } from '../prisma/seed/seed.js';
import { roster } from '../prisma/seed/data.js';
import { computeStandings } from '../src/matches/standings.js';
import { createPrismaClient } from '../src/prisma/client.js';
import { forClub } from '../src/prisma/for-club.js';

const prisma = createPrismaClient(process.env.TEST_DATABASE_URL as string);
let gezira: string;
let other: string;

beforeAll(async () => {
  await seedDemo(prisma, 'Test#1234');
  gezira = (await prisma.club.findUniqueOrThrow({ where: { slug: 'gezira' } })).id;
  other = (await prisma.club.create({ data: { name: 'Other club', slug: 'other' } })).id;
}, 60_000);
afterAll(() => prisma.$disconnect());

describe('club isolation', () => {
  it('hides another club’s rows from every kind of read', async () => {
    const db = forClub(prisma, other);
    const haya = await prisma.member.findFirstOrThrow({ where: { membershipNo: '204518' } });
    expect(await db.member.findMany()).toEqual([]);
    expect(await db.member.count()).toBe(0);
    expect(await db.member.findUnique({ where: { id: haya.id } })).toBeNull();
    // Naming the other club in the filter does not help.
    expect(await db.member.findMany({ where: { clubId: gezira } })).toEqual([]);
    expect(await db.member.findMany({ where: { OR: [{ id: haya.id }, {}] } })).toEqual([]);
  });

  it('cannot change, move or delete another club’s rows', async () => {
    const db = forClub(prisma, other);
    const court = await prisma.court.findFirstOrThrow({ where: { clubId: gezira } });
    await expect(
      db.court.update({ where: { id: court.id }, data: { name: 'Taken' } }),
    ).rejects.toThrow();
    expect((await db.court.updateMany({ data: { name: 'Taken' } })).count).toBe(0);
    expect((await db.court.deleteMany()).count).toBe(0);

    await forClub(prisma, gezira).court.update({
      where: { id: court.id },
      data: { clubId: other },
    });
    expect((await prisma.court.findUniqueOrThrow({ where: { id: court.id } })).clubId).toBe(gezira);
  });

  it('writes the club on create, whatever the caller passes', async () => {
    const plan = await forClub(prisma, other).membershipPlan.create({
      data: { clubId: gezira, name: 'Plan', memberType: 'MAIN', months: 1, pricePiastres: 100 },
    });
    expect(plan.clubId).toBe(other);
  });

  it('refuses tables that have no club', async () => {
    await expect(forClub(prisma, other).refreshToken.findMany()).rejects.toThrow(
      /not owned by a club/,
    );
  });
});

describe('double booking', () => {
  it('is rejected by the database, also when two members book at the same moment', async () => {
    const court = await prisma.court.findFirstOrThrow({
      where: { clubId: gezira, name: 'Padel Court 2' },
    });
    const members = await prisma.member.findMany({ where: { clubId: gezira }, take: 2 });
    const startsAt = new Date('2026-12-20T15:00:00Z');
    const book = (memberId: string) =>
      prisma.booking.create({
        data: {
          clubId: gezira,
          courtId: court.id,
          memberId,
          startsAt,
          hours: [startsAt.toISOString()],
          endsAt: new Date('2026-12-20T16:00:00Z'),
          pricePiastres: 40000,
          depositPiastres: 10000,
          bookingSlots: { create: { clubId: gezira, courtId: court.id, startsAt } },
        },
      });
    const results = await Promise.allSettled(members.map((m) => book(m.id)));
    expect(results.map((r) => r.status).sort()).toEqual(['fulfilled', 'rejected']);
    expect(results.find((r) => r.status === 'rejected')).toMatchObject({
      reason: { code: 'P2002' },
    });
    // The loser leaves no booking behind.
    expect(await prisma.booking.count({ where: { courtId: court.id, startsAt } })).toBe(1);
  });
});

describe('demo data matches Figma', () => {
  it('can run twice without changes', async () => {
    expect(await seedDemo(prisma, 'x')).toBe(false);
  });

  it('gives the standings screen numbers', async () => {
    const competition = await prisma.competition.findFirstOrThrow({
      include: { competitionEntries: true },
    });
    const played = await prisma.match.findMany({
      where: { competitionId: competition.id, status: 'PLAYED' },
    });
    const table = computeStandings(
      competition.competitionEntries,
      played.map((m) => ({
        ...m,
        scoreFor: m.scoreFor as number,
        scoreAgainst: m.scoreAgainst as number,
      })),
      competition,
    );
    expect(table.map((r) => r.points).slice(0, 4)).toEqual([17, 15, 14, 12]);
    expect(table[0]?.name).toBe('Ahly U16');
    expect(table[2]).toMatchObject({
      name: 'Our team',
      won: 7,
      lost: 3,
      difference: 64,
      pointsFor: 712,
      pointsAgainst: 648,
    });
    expect(table.every((r) => r.played === 10)).toBe(true);
  });

  it('gives the attendance percentages on the roster', async () => {
    const players = await prisma.teamPlayer.findMany({
      where: { team: { name: 'Under 16', sport: { name: 'Basketball' } } },
      include: { member: true, attendances: true },
      orderBy: { shirtNo: 'asc' },
    });
    const shown = players.map((p) => {
      const attended = p.attendances.filter((a) => a.status === 'ATTENDED').length;
      return [p.member.fullName, Math.round((attended / p.attendances.length) * 100)];
    });
    expect(shown).toEqual(roster.map(([name, , percent]) => [name, percent]));
  });

  it('has exactly one player on medical hold', async () => {
    const latest = await prisma.clearance.findMany({
      orderBy: { effectiveAt: 'desc' },
      distinct: ['memberId'],
      include: { member: true },
    });
    expect(latest.filter((c) => c.status === 'MEDICAL_HOLD').map((c) => c.member.fullName)).toEqual(
      ['Zeina Mahmoud'],
    );
  });

  it('gives the payments total and match top scorers', async () => {
    const paid = await prisma.payment.aggregate({
      where: { member: { membershipNo: '204518' } },
      _sum: { amountPiastres: true },
      _count: true,
    });
    expect(paid).toMatchObject({ _count: 8, _sum: { amountPiastres: 550_000 } });
    const matches = await prisma.match.findMany({
      where: { round: { gte: 6, lte: 10 } },
      include: { matchScorers: true },
    });
    for (const m of matches)
      expect(m.matchScorers.reduce((n, s) => n + s.points, 0)).toBe(m.scoreFor);
  });

  it('stores times in UTC', async () => {
    const [row] = await prisma.$queryRaw<{ t: string }[]>`
      SELECT DATE_FORMAT(starts_at, '%Y-%m-%d %H:%i') AS t FROM sessions WHERE title = 'Technical training'`;
    expect(row?.t).toBe('2026-12-05 08:00');
  });
});
