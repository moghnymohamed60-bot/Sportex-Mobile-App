import { Body, Controller, Delete, Get, HttpCode, Inject, Param, Post, Put } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import {
  postNewsSchema,
  saveCourtSchema,
  savePlanSchema,
  saveTripSchema,
  type PostNewsInput,
  type SaveCourtInput,
  type SavePlanInput,
  type SaveTripInput,
} from '@sportex/shared';
import { type Actor, CurrentActor, Roles } from '../auth/access.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { FacilitiesService } from './facilities.service.js';
import { OverviewService } from './overview.service.js';

@Roles('ADMIN')
@Controller('admin')
export class AdminController {
  constructor(
    @Inject(OverviewService) private readonly office: OverviewService,
    @Inject(FacilitiesService) private readonly facilities: FacilitiesService,
  ) {}

  @Get('overview')
  overview(@CurrentActor() actor: Actor) {
    return this.office.overview(actor);
  }

  @Get('renewals')
  renewals(@CurrentActor() actor: Actor) {
    return this.office.renewals(actor);
  }

  @Get('courts')
  courts(@CurrentActor() actor: Actor) {
    return this.facilities.courts(actor);
  }

  @Post('courts')
  addCourt(@CurrentActor() actor: Actor, @Body(new ZodPipe(saveCourtSchema)) body: SaveCourtInput) {
    return this.facilities.saveCourt(actor, null, body);
  }

  @Put('courts/:id')
  saveCourt(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body(new ZodPipe(saveCourtSchema)) body: SaveCourtInput,
  ) {
    return this.facilities.saveCourt(actor, id, body);
  }

  @Get('plans')
  plans(@CurrentActor() actor: Actor) {
    return this.facilities.plans(actor);
  }

  @Post('plans')
  addPlan(@CurrentActor() actor: Actor, @Body(new ZodPipe(savePlanSchema)) body: SavePlanInput) {
    return this.facilities.savePlan(actor, null, body);
  }

  @Put('plans/:id')
  savePlan(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body(new ZodPipe(savePlanSchema)) body: SavePlanInput,
  ) {
    return this.facilities.savePlan(actor, id, body);
  }

  @Get('trips')
  trips(@CurrentActor() actor: Actor) {
    return this.facilities.tripList(actor);
  }

  @Post('trips')
  addTrip(@CurrentActor() actor: Actor, @Body(new ZodPipe(saveTripSchema)) body: SaveTripInput) {
    return this.facilities.saveTrip(actor, null, body);
  }

  @Put('trips/:id')
  saveTrip(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body(new ZodPipe(saveTripSchema)) body: SaveTripInput,
  ) {
    return this.facilities.saveTrip(actor, id, body);
  }

  @HttpCode(200)
  @Post('trips/:id/cancel')
  cancelTrip(@CurrentActor() actor: Actor, @Param('id') id: string) {
    return this.facilities.cancelTrip(actor, id);
  }

  /** Every post reaches the phone of each member, so an accident can't send hundreds. */
  @Throttle({ default: { limit: 20, ttl: 60 * 60_000 } })
  @Post('announcements')
  postNews(@CurrentActor() actor: Actor, @Body(new ZodPipe(postNewsSchema)) body: PostNewsInput) {
    return this.facilities.postNews(actor, body);
  }

  @HttpCode(204)
  @Delete('announcements/:id')
  removeNews(@CurrentActor() actor: Actor, @Param('id') id: string) {
    return this.facilities.removeNews(actor, id);
  }
}
