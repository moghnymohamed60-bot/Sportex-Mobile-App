import { Body, Controller, Get, HttpCode, Inject, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import {
  completeSignupSchema,
  membershipSchema,
  startSignupSchema,
  type CompleteSignupInput,
  type MembershipInput,
  type StartSignupInput,
} from '@sportex/shared';
import { ZodPipe } from '../common/zod.pipe.js';
import { Public } from './access.js';
import { SignupService } from './signup.service.js';

const QUARTER = 15 * 60_000;

@Public()
@Controller('signup')
export class SignupController {
  constructor(@Inject(SignupService) private readonly signup: SignupService) {}

  @Get('clubs')
  clubs() {
    return this.signup.clubs();
  }

  @Throttle({ default: { limit: 10, ttl: QUARTER } })
  @HttpCode(200)
  @Post('verify')
  verify(@Body(new ZodPipe(membershipSchema)) body: MembershipInput) {
    return this.signup.verify(body);
  }

  @Throttle({ default: { limit: 10, ttl: QUARTER } })
  @HttpCode(200)
  @Post('start')
  start(@Body(new ZodPipe(startSignupSchema)) body: StartSignupInput) {
    return this.signup.start(body);
  }

  @Throttle({ default: { limit: 20, ttl: QUARTER } })
  @HttpCode(204)
  @Post('complete')
  complete(@Body(new ZodPipe(completeSignupSchema)) body: CompleteSignupInput) {
    return this.signup.complete(body);
  }
}
