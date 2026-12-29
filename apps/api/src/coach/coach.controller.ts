import { Body, Controller, Get, HttpCode, Inject, Param, Post, Put, Query } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import {
  attendanceQuerySchema,
  coachPlanQuerySchema,
  createSessionSchema,
  recordResultSchema,
  reportInjurySchema,
  saveAnalyticsSchema,
  saveAttendanceSchema,
  teamQuerySchema,
  type CreateSessionInput,
  type RecordResultInput,
  type ReportInjuryInput,
  type SaveAnalyticsInput,
  type SaveAttendanceInput,
} from '@sportex/shared';
import { type Actor, CurrentActor, Roles } from '../auth/access.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { AttendanceService } from './attendance.service.js';
import { PlanService } from './plan.service.js';
import { PlayersService } from './players.service.js';
import { ResultsService } from './results.service.js';

const Limited = (limit: number) => Throttle({ default: { limit, ttl: 10 * 60_000 } });
type TeamQuery = { team?: string };

/** What a coach sees and changes, for the teams they coach. No medical details pass here. */
@Roles('COACH')
@Controller('coach')
export class CoachController {
  constructor(
    @Inject(PlanService) private readonly plans: PlanService,
    @Inject(AttendanceService) private readonly attendance: AttendanceService,
    @Inject(PlayersService) private readonly players: PlayersService,
    @Inject(ResultsService) private readonly results: ResultsService,
  ) {}

  @Get('home')
  home(@CurrentActor() actor: Actor, @Query(new ZodPipe(teamQuerySchema)) { team }: TeamQuery) {
    return this.plans.home(actor, team);
  }

  @Get('plan')
  plan(
    @CurrentActor() actor: Actor,
    @Query(new ZodPipe(coachPlanQuerySchema)) { team, day }: TeamQuery & { day?: string },
  ) {
    return this.plans.plan(actor, team, day);
  }

  @Limited(60)
  @Post('sessions')
  addSession(
    @CurrentActor() actor: Actor,
    @Body(new ZodPipe(createSessionSchema)) body: CreateSessionInput,
  ) {
    return this.plans.addSession(actor, body);
  }

  @Get('attendance')
  sheet(
    @CurrentActor() actor: Actor,
    @Query(new ZodPipe(attendanceQuerySchema)) query: TeamQuery & { session?: string },
  ) {
    return this.attendance.sheet(actor, query.team, query.session);
  }

  @Limited(60)
  @Put('sessions/:id/attendance')
  saveAttendance(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body(new ZodPipe(saveAttendanceSchema)) body: SaveAttendanceInput,
  ) {
    return this.attendance.save(actor, id, body);
  }

  @Get('players')
  list(@CurrentActor() actor: Actor, @Query(new ZodPipe(teamQuerySchema)) { team }: TeamQuery) {
    return this.players.list(actor, team);
  }

  @Get('players/:id')
  player(@CurrentActor() actor: Actor, @Param('id') id: string) {
    return this.players.get(actor, id);
  }

  @Limited(120)
  @Put('players/:id/analytics')
  saveAnalytics(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body(new ZodPipe(saveAnalyticsSchema)) body: SaveAnalyticsInput,
  ) {
    return this.players.saveAnalytics(actor, id, body);
  }

  @Get('players/:id/injury')
  injuryForm(@CurrentActor() actor: Actor, @Param('id') id: string) {
    return this.players.injuryForm(actor, id);
  }

  @Limited(30)
  @HttpCode(201)
  @Post('players/:id/injury')
  reportInjury(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body(new ZodPipe(reportInjurySchema)) body: ReportInjuryInput,
  ) {
    return this.players.reportInjury(actor, id, body);
  }

  @Get('results')
  overview(@CurrentActor() actor: Actor, @Query(new ZodPipe(teamQuerySchema)) { team }: TeamQuery) {
    return this.results.overview(actor, team);
  }

  @Get('matches/:id')
  match(@CurrentActor() actor: Actor, @Param('id') id: string) {
    return this.results.match(actor, id);
  }

  @Limited(60)
  @Put('matches/:id/result')
  record(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body(new ZodPipe(recordResultSchema)) body: RecordResultInput,
  ) {
    return this.results.record(actor, id, body);
  }
}
