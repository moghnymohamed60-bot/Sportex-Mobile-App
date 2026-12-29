import { Body, Controller, Get, HttpCode, Inject, Param, Post, Query, Res } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import {
  createVisitorSchema,
  denyVisitorSchema,
  gateCodeSchema,
  reviewSchema,
  visitorReviewQuerySchema,
  type CreateVisitorInput,
  type DenyVisitorInput,
  type GateCodeInput,
  type ReviewInput,
  type VisitorReviewQuery,
} from '@sportex/shared';
import type { Response } from 'express';
import { type Actor, CurrentActor, Public, Roles } from '../auth/access.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { endedPage, passPage } from './pass-page.js';
import { VisitorsService } from './visitors.service.js';

const MINUTE = 60_000;

@Roles('MEMBER')
@Controller('visitors')
export class VisitorsController {
  constructor(@Inject(VisitorsService) private readonly visitors: VisitorsService) {}

  @Get()
  list(@CurrentActor() actor: Actor) {
    return this.visitors.list(actor);
  }

  @Throttle({ default: { limit: 20, ttl: 10 * MINUTE } })
  @Post()
  create(
    @CurrentActor() actor: Actor,
    @Body(new ZodPipe(createVisitorSchema)) body: CreateVisitorInput,
  ) {
    return this.visitors.create(actor, body);
  }

  @Get(':id')
  get(@CurrentActor() actor: Actor, @Param('id') id: string) {
    return this.visitors.get(actor, id);
  }

  @HttpCode(200)
  @Post(':id/cancel')
  cancel(@CurrentActor() actor: Actor, @Param('id') id: string) {
    return this.visitors.cancel(actor, id);
  }
}

@Roles('ADMIN')
@Controller('admin/visitors')
export class VisitorReviewController {
  constructor(@Inject(VisitorsService) private readonly visitors: VisitorsService) {}

  @Get()
  list(
    @CurrentActor() actor: Actor,
    @Query(new ZodPipe(visitorReviewQuerySchema)) query: VisitorReviewQuery,
  ) {
    return this.visitors.reviews(actor, query);
  }

  @HttpCode(200)
  @Post(':id/review')
  review(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body(new ZodPipe(reviewSchema)) body: ReviewInput,
  ) {
    return this.visitors.review(actor, id, body);
  }
}

@Roles('GATE', 'ADMIN')
@Controller('gate')
export class GateController {
  constructor(@Inject(VisitorsService) private readonly visitors: VisitorsService) {}

  /** Shows who the pass is for. It can still be used after this. */
  @HttpCode(200)
  @Post('passes/check')
  check(@CurrentActor() actor: Actor, @Body(new ZodPipe(gateCodeSchema)) { code }: GateCodeInput) {
    return this.visitors.check(actor, code);
  }

  @HttpCode(200)
  @Post('passes/enter')
  enter(@CurrentActor() actor: Actor, @Body(new ZodPipe(gateCodeSchema)) { code }: GateCodeInput) {
    return this.visitors.enter(actor, code);
  }

  @HttpCode(204)
  @Post('passes/deny')
  deny(@CurrentActor() actor: Actor, @Body(new ZodPipe(denyVisitorSchema)) body: DenyVisitorInput) {
    return this.visitors.deny(actor, body);
  }

  @Get('entries')
  entries(@CurrentActor() actor: Actor) {
    return this.visitors.entries(actor);
  }
}

/** The page behind "Share link". Whoever has the code can already use the pass. */
@Public()
@Controller('visitor-pass')
export class PassPageController {
  constructor(@Inject(VisitorsService) private readonly visitors: VisitorsService) {}

  @Throttle({ default: { limit: 60, ttl: MINUTE } })
  @Get(':code')
  async page(@Param('code') code: string, @Res() response: Response) {
    const pass = await this.visitors.shared(code);
    response
      .status(pass ? 200 : 410)
      .set({
        'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'",
        'Cache-Control': 'no-store',
        'Referrer-Policy': 'no-referrer',
      })
      .type('html')
      .send(pass ? await passPage(pass) : endedPage());
  }
}
