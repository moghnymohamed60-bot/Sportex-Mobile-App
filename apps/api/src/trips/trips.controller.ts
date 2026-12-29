import { Body, Controller, Get, HttpCode, Inject, Param, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import {
  createTripBookingSchema,
  findPassengerSchema,
  payBookingSchema,
  type CreateTripBookingInput,
  type FindPassengerInput,
  type PayBookingInput,
} from '@sportex/shared';
import { type Actor, CurrentActor, Roles } from '../auth/access.js';
import { IdempotencyKey } from '../common/idempotency-key.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { TripsService } from './trips.service.js';

const Limited = (limit: number) => Throttle({ default: { limit, ttl: 10 * 60_000 } });

@Roles('MEMBER')
@Controller()
export class TripsController {
  constructor(@Inject(TripsService) private readonly trips: TripsService) {}

  @Get('trips')
  list(@CurrentActor() actor: Actor) {
    return this.trips.list(actor);
  }

  @Get('trips/:id')
  details(@CurrentActor() actor: Actor, @Param('id') id: string) {
    return this.trips.details(actor, id);
  }

  /** Looks up one member by number, so the limit keeps people from reading the member list. */
  @Limited(20)
  @HttpCode(200)
  @Post('trips/:id/passengers')
  findPassenger(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body(new ZodPipe(findPassengerSchema)) body: FindPassengerInput,
  ) {
    return this.trips.findPassenger(actor, id, body);
  }

  @Limited(20)
  @Post('trips/:id/bookings')
  book(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body(new ZodPipe(createTripBookingSchema)) body: CreateTripBookingInput,
    @IdempotencyKey() key: string,
  ) {
    return this.trips.book(actor, id, body, key);
  }

  @Get('trip-bookings/:id')
  get(@CurrentActor() actor: Actor, @Param('id') id: string) {
    return this.trips.get(actor, id);
  }

  @Limited(20)
  @Post('trip-bookings/:id/pay')
  pay(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body(new ZodPipe(payBookingSchema)) body: PayBookingInput,
    @IdempotencyKey() key: string,
  ) {
    return this.trips.pay(actor, id, body, key);
  }

  @HttpCode(200)
  @Post('trip-bookings/:id/cancel')
  cancel(@CurrentActor() actor: Actor, @Param('id') id: string) {
    return this.trips.cancel(actor, id);
  }
}
