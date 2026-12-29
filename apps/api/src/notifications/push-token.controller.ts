import { Body, Controller, Delete, HttpCode, Inject, Param, Put } from '@nestjs/common';
import { pushTokenSchema, type PushTokenInput } from '@sportex/shared';
import { type Actor, AnyRole, CurrentActor } from '../auth/access.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { NotifierService } from './notifier.service.js';

@AnyRole()
@Controller('push-tokens')
export class PushTokenController {
  constructor(@Inject(NotifierService) private readonly notifier: NotifierService) {}

  @HttpCode(204)
  @Put()
  add(@CurrentActor() actor: Actor, @Body(new ZodPipe(pushTokenSchema)) body: PushTokenInput) {
    return this.notifier.addToken(actor, body);
  }

  @HttpCode(204)
  @Delete(':token')
  remove(@CurrentActor() actor: Actor, @Param('token') token: string) {
    return this.notifier.removeToken(actor, token);
  }
}
