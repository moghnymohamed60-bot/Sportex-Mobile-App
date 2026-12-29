import { Body, Controller, Get, HttpCode, Inject, Param, Post, Query } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import {
  createRegistrationSchema,
  reviewQuerySchema,
  reviewSchema,
  type CreateRegistrationInput,
  type ReviewInput,
  type ReviewQuery,
} from '@sportex/shared';
import { type Actor, CurrentActor, Roles } from '../auth/access.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { SportsService } from './sports.service.js';

@Roles('MEMBER')
@Controller()
export class SportsController {
  constructor(@Inject(SportsService) private readonly sports: SportsService) {}

  @Get('sports')
  list(@CurrentActor() actor: Actor) {
    return this.sports.list(actor);
  }

  @Get('sports/:id/teams')
  teams(@CurrentActor() actor: Actor, @Param('id') id: string) {
    return this.sports.teams(actor, id);
  }

  @Get('teams/:id/join')
  joinOptions(@CurrentActor() actor: Actor, @Param('id') id: string) {
    return this.sports.joinOptions(actor, id);
  }

  /** Asking twice gives the request that is already waiting. */
  @Throttle({ default: { limit: 20, ttl: 10 * 60_000 } })
  @Post('registrations')
  register(
    @CurrentActor() actor: Actor,
    @Body(new ZodPipe(createRegistrationSchema)) body: CreateRegistrationInput,
  ) {
    return this.sports.register(actor, body);
  }

  @Get('registrations/:id')
  get(@CurrentActor() actor: Actor, @Param('id') id: string) {
    return this.sports.get(actor, id);
  }
}

@Roles('ADMIN')
@Controller('admin/registrations')
export class RegistrationReviewController {
  constructor(@Inject(SportsService) private readonly sports: SportsService) {}

  @Get()
  list(@CurrentActor() actor: Actor, @Query(new ZodPipe(reviewQuerySchema)) query: ReviewQuery) {
    return this.sports.reviews(actor, query);
  }

  @HttpCode(200)
  @Post(':id/review')
  review(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body(new ZodPipe(reviewSchema)) body: ReviewInput,
  ) {
    return this.sports.review(actor, id, body);
  }
}
