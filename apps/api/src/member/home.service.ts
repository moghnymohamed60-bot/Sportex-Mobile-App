import { Inject, Injectable } from '@nestjs/common';
import { addDays, todayIn, zonedToUtc, type Home, type Services } from '@sportex/shared';
import type { Actor } from '../auth/access.js';
import { Clock } from '../common/clock.js';
import { StorageService } from '../storage/storage.service.js';
import { MemberContext } from './member-context.js';
import { NewsService } from './news.service.js';
import { sessionsBetween } from './sessions.js';

const STORIES = 3;
const EVENTS = 3;
const WEEK = 7 * 24 * 60 * 60 * 1000;

@Injectable()
export class HomeService {
  constructor(
    @Inject(MemberContext) private readonly context: MemberContext,
    @Inject(NewsService) private readonly news: NewsService,
    @Inject(StorageService) private readonly storage: StorageService,
    @Inject(Clock) private readonly clock: Clock,
  ) {}

  async home(actor: Actor): Promise<Home> {
    const now = this.clock.now();
    const { db, club, member, players, teams } = await this.context.load(actor);
    const today = todayIn(club.timezone, now);
    const tomorrow = addDays(today, 1);
    const published = this.news.published();
    const newest = [{ publishedAt: 'desc' }, { id: 'desc' }] as const;
    const [stories, latest, events, unread, sessions, photoUrl] = await Promise.all([
      // News with a picture goes in the carousel, the newest other news or event in the card.
      db.announcement.findMany({
        where: { ...published, imageKey: { not: null }, eventAt: null },
        orderBy: [...newest],
        take: STORIES,
      }),
      db.announcement.findFirst({
        where: { ...published, OR: [{ imageKey: null }, { eventAt: { not: null } }] },
        orderBy: [...newest],
      }),
      db.announcement.findMany({
        where: { ...published, eventAt: { gte: now } },
        orderBy: { eventAt: 'asc' },
        take: EVENTS,
      }),
      this.news.unread(actor),
      sessionsBetween(
        db,
        players.map((p) => p.teamId),
        today,
        tomorrow,
        club.timezone,
      ),
      member.photoKey ? this.storage.url(member.photoKey) : null,
    ]);
    const midnight = zonedToUtc(tomorrow, '00:00', club.timezone).toISOString();
    return {
      now: now.toISOString(),
      today,
      memberNo: member.membershipNo,
      photoUrl,
      teams,
      unread,
      stories: await Promise.all(stories.map((row) => this.news.view(row))),
      latest: latest && (await this.news.view(latest)),
      events: await Promise.all(events.map((row) => this.news.view(row))),
      sessions: sessions.filter((s) => s.startsAt < midnight),
      tomorrow: sessions.filter((s) => s.startsAt >= midnight),
    };
  }

  async services(actor: Actor): Promise<Services> {
    const now = this.clock.now();
    const { db, club, member } = await this.context.load(actor);
    const today = todayIn(club.timezone, now);
    const month = today.slice(0, 7);
    const nextMonth = addDays(`${month}-28`, 4).slice(0, 7);
    const [courts, tripsThisMonth, membership, family, newStories] = await Promise.all([
      db.court.findMany({
        where: { isActive: true, deletedAt: null },
        select: { sport: true },
        orderBy: { createdAt: 'asc' },
      }),
      db.trip.count({
        where: {
          status: 'OPEN',
          deletedAt: null,
          startsAt: {
            gte: now,
            lt: zonedToUtc(`${nextMonth}-01`, '00:00', club.timezone),
          },
        },
      }),
      db.membership.findFirst({
        where: { memberId: member.id, status: 'ACTIVE' },
        orderBy: { endsOn: 'desc' },
      }),
      db.familyLink.findMany({
        where: { ownerId: member.id, member: { deletedAt: null } },
        include: { member: true },
        orderBy: { id: 'asc' },
      }),
      db.announcement.count({
        where: {
          ...this.news.published(),
          AND: { publishedAt: { gt: new Date(now.getTime() - WEEK) } },
        },
      }),
    ]);
    return {
      now: now.toISOString(),
      courtSports: [...new Set(courts.map((court) => court.sport))],
      tripsThisMonth,
      membershipEndsOn: membership?.endsOn.toISOString().slice(0, 10) ?? null,
      family: family.map((link) => link.member.fullName),
      newStories,
    };
  }
}
