import {
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  Logger,
  Param,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { paymentQuerySchema, type PageQuery } from '@sportex/shared';
import type { Response } from 'express';
import { type Actor, CurrentActor, Public, Roles } from '../auth/access.js';
import { ApiException } from '../common/api-exception.js';
import { ZodPipe } from '../common/zod.pipe.js';
import type { Config } from '../config.js';
import { CONFIG } from '../tokens.js';
import { WebhookRefused } from './payment-provider.js';
import { PaymentsService } from './payments.service.js';

@Controller('payments')
export class PaymentsController {
  private readonly logger = new Logger(PaymentsController.name);

  constructor(
    @Inject(CONFIG) private readonly config: Config,
    @Inject(PaymentsService) private readonly payments: PaymentsService,
  ) {}

  @Roles('MEMBER')
  @Get()
  list(@CurrentActor() actor: Actor, @Query(new ZodPipe(paymentQuerySchema)) page: PageQuery) {
    return this.payments.list(actor, page);
  }

  @Roles('MEMBER')
  @Get('summary')
  summary(@CurrentActor() actor: Actor) {
    return this.payments.summary(actor);
  }

  /** Called by the provider. The signature is what proves who is calling. */
  @Public()
  @SkipThrottle()
  @HttpCode(200)
  @Post('webhook/:provider')
  async webhook(
    @Param('provider') provider: string,
    @Body() body: unknown,
    @Query() query: Record<string, unknown>,
  ) {
    if (provider !== this.payments.provider.name) {
      throw new ApiException('NOT_FOUND', 'This provider is not in use.');
    }
    try {
      const result = this.payments.provider.readWebhook(body, query);
      if (result) await this.payments.settle(result);
    } catch (error) {
      if (!(error instanceof WebhookRefused)) throw error;
      this.logger.warn(`Payment message refused: ${error.message}`);
      throw new ApiException('FORBIDDEN', 'The signature is not right.');
    }
    return { received: true };
  }

  /** The provider sends the person here. It only opens the app again; the webhook decides. */
  @Public()
  @Get('return')
  return(@Query() query: Record<string, unknown>, @Res() response: Response) {
    const base = query.to === 'web' ? `${this.config.APP_URL}/` : 'sportex://';
    const [name, page] =
      typeof query.renewal === 'string'
        ? (['renewal', 'membership/checkout'] as const)
        : typeof query.trip === 'string'
          ? (['trip', 'trips/checkout'] as const)
          : (['booking', 'book/checkout'] as const);
    const id = typeof query[name] === 'string' ? query[name] : '';
    response.redirect(303, `${base}${page}?${new URLSearchParams({ [name]: id })}`);
  }
}
