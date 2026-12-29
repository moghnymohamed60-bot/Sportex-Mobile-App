import { Body, Controller, Get, HttpCode, Inject, Param, Post, Query } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import {
  createRenewalSchema,
  payRenewalSchema,
  reviewQuerySchema,
  reviewSchema,
  uploadDocumentSchema,
  type CreateRenewalInput,
  type PayRenewalInput,
  type ReviewInput,
  type ReviewQuery,
  type UploadDocumentInput,
} from '@sportex/shared';
import { type Actor, CurrentActor, Roles } from '../auth/access.js';
import { IdempotencyKey } from '../common/idempotency-key.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { MembershipService } from './membership.service.js';
import { SwitchService } from './switch.service.js';

const TEN_MINUTES = 10 * 60_000;
const Limited = (limit: number) => Throttle({ default: { limit, ttl: TEN_MINUTES } });

@Roles('MEMBER')
@Controller()
export class MembershipController {
  constructor(
    @Inject(MembershipService) private readonly membership: MembershipService,
    @Inject(SwitchService) private readonly switches: SwitchService,
  ) {}

  @Get('membership')
  overview(@CurrentActor() actor: Actor) {
    return this.membership.overview(actor);
  }

  @Get('membership/switch')
  switchState(@CurrentActor() actor: Actor) {
    return this.switches.state(actor);
  }

  @Limited(40)
  @Post('membership/switch/documents')
  startUpload(
    @CurrentActor() actor: Actor,
    @Body(new ZodPipe(uploadDocumentSchema)) body: UploadDocumentInput,
  ) {
    return this.switches.startUpload(actor, body);
  }

  @Limited(40)
  @HttpCode(200)
  @Post('membership/switch/documents/:id/uploaded')
  finishUpload(@CurrentActor() actor: Actor, @Param('id') id: string) {
    return this.switches.finishUpload(actor, id);
  }

  /** Asking twice gives the request that is already waiting. */
  @Limited(10)
  @HttpCode(200)
  @Post('membership/switch')
  submitSwitch(@CurrentActor() actor: Actor) {
    return this.switches.submit(actor);
  }

  @Get('renewals/options')
  renewalOptions(@CurrentActor() actor: Actor) {
    return this.membership.options(actor);
  }

  @Limited(20)
  @Post('renewals')
  renew(
    @CurrentActor() actor: Actor,
    @Body(new ZodPipe(createRenewalSchema)) body: CreateRenewalInput,
    @IdempotencyKey() key: string,
  ) {
    return this.membership.create(actor, body, key);
  }

  @Get('renewals/:id')
  renewal(@CurrentActor() actor: Actor, @Param('id') id: string) {
    return this.membership.get(actor, id);
  }

  @Limited(20)
  @Post('renewals/:id/pay')
  pay(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body(new ZodPipe(payRenewalSchema)) body: PayRenewalInput,
    @IdempotencyKey() key: string,
  ) {
    return this.membership.pay(actor, id, body, key);
  }
}

/** The club's side. */
@Roles('ADMIN')
@Controller('admin')
export class MembershipAdminController {
  constructor(
    @Inject(MembershipService) private readonly membership: MembershipService,
    @Inject(SwitchService) private readonly switches: SwitchService,
  ) {}

  @HttpCode(204)
  @Post('renewals/:id/received')
  received(@CurrentActor() actor: Actor, @Param('id') id: string) {
    return this.membership.receivedAtClub(actor, id);
  }

  @Get('switch-requests')
  list(@CurrentActor() actor: Actor, @Query(new ZodPipe(reviewQuerySchema)) query: ReviewQuery) {
    return this.switches.reviews(actor, query);
  }

  @Get('switch-requests/:id')
  detail(@CurrentActor() actor: Actor, @Param('id') id: string) {
    return this.switches.reviewDetail(actor, id);
  }

  @HttpCode(200)
  @Post('switch-requests/:id/review')
  review(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body(new ZodPipe(reviewSchema)) body: ReviewInput,
  ) {
    return this.switches.review(actor, id, body);
  }
}
