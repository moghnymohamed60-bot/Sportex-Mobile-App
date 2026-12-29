import { Body, Controller, Delete, Get, HttpCode, Inject, Param, Post, Put } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import {
  createBookingSchema,
  payBookingSchema,
  type CreateBookingInput,
  type PayBookingInput,
} from '@sportex/shared';
import { type Actor, CurrentActor, Roles } from '../auth/access.js';
import { IdempotencyKey } from '../common/idempotency-key.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { BookingsService } from './bookings.service.js';

const MINUTE = 60_000;

@Roles('MEMBER')
@Controller()
export class BookingsController {
  constructor(@Inject(BookingsService) private readonly bookings: BookingsService) {}

  @Get('courts')
  courts(@CurrentActor() actor: Actor) {
    return this.bookings.courts(actor);
  }

  @Get('courts/:id/times')
  times(@CurrentActor() actor: Actor, @Param('id') id: string) {
    return this.bookings.times(actor, id);
  }

  @Throttle({ default: { limit: 20, ttl: 10 * MINUTE } })
  @Post('bookings')
  create(
    @CurrentActor() actor: Actor,
    @Body(new ZodPipe(createBookingSchema)) body: CreateBookingInput,
    @IdempotencyKey() key: string,
  ) {
    return this.bookings.create(actor, body, key);
  }

  @Get('bookings/:id')
  get(@CurrentActor() actor: Actor, @Param('id') id: string) {
    return this.bookings.get(actor, id);
  }

  @Throttle({ default: { limit: 20, ttl: 10 * MINUTE } })
  @Post('bookings/:id/pay')
  pay(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body(new ZodPipe(payBookingSchema)) body: PayBookingInput,
    @IdempotencyKey() key: string,
  ) {
    return this.bookings.pay(actor, id, body, key);
  }

  @HttpCode(200)
  @Post('bookings/:id/cancel')
  cancel(@CurrentActor() actor: Actor, @Param('id') id: string) {
    return this.bookings.cancel(actor, id);
  }

  @HttpCode(204)
  @Put('bookings/:id/players/me')
  join(@CurrentActor() actor: Actor, @Param('id') id: string) {
    return this.bookings.join(actor, id);
  }

  @HttpCode(204)
  @Delete('bookings/:id/players/me')
  leave(@CurrentActor() actor: Actor, @Param('id') id: string) {
    return this.bookings.leave(actor, id);
  }
}
