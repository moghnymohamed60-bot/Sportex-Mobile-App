import { Body, Controller, Get, HttpCode, Inject, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginCodeSchema,
  loginSchema,
  refreshSchema,
  resetPasswordSchema,
  type ChangePasswordInput,
  type LoginCodeInput,
  type LoginInput,
  type ResetPasswordInput,
} from '@sportex/shared';
import { ZodPipe } from '../common/zod.pipe.js';
import { type Actor, AnyRole, CurrentActor, Public } from './access.js';
import { AuthService } from './auth.service.js';

const MINUTE = 60_000;

@Controller('auth')
export class AuthController {
  constructor(@Inject(AuthService) private readonly auth: AuthService) {}

  @Public()
  @Throttle({ default: { limit: 10, ttl: MINUTE } })
  @HttpCode(200)
  @Post('login')
  login(@Body(new ZodPipe(loginSchema)) body: LoginInput) {
    return this.auth.login(body);
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: MINUTE } })
  @HttpCode(200)
  @Post('login/code')
  loginCode(@Body(new ZodPipe(loginCodeSchema)) body: LoginCodeInput) {
    return this.auth.loginCode(body);
  }

  @AnyRole()
  @Throttle({ default: { limit: 10, ttl: 15 * MINUTE } })
  @HttpCode(200)
  @Post('change-password')
  changePassword(
    @CurrentActor() actor: Actor,
    @Body(new ZodPipe(changePasswordSchema)) body: ChangePasswordInput,
  ) {
    return this.auth.changePassword(actor.userId, body);
  }

  @Public()
  @Throttle({ default: { limit: 30, ttl: MINUTE } })
  @HttpCode(200)
  @Post('refresh')
  refresh(@Body(new ZodPipe(refreshSchema)) body: { refreshToken: string }) {
    return this.auth.refresh(body.refreshToken);
  }

  @Public()
  @HttpCode(204)
  @Post('logout')
  logout(@Body(new ZodPipe(refreshSchema)) body: { refreshToken: string }) {
    return this.auth.logout(body.refreshToken);
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 15 * MINUTE } })
  @HttpCode(202)
  @Post('forgot-password')
  forgotPassword(@Body(new ZodPipe(forgotPasswordSchema)) body: { email: string }) {
    this.auth.forgotPassword(body.email);
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 15 * MINUTE } })
  @HttpCode(204)
  @Post('reset-password')
  resetPassword(@Body(new ZodPipe(resetPasswordSchema)) body: ResetPasswordInput) {
    return this.auth.resetPassword(body);
  }

  @AnyRole()
  @Get('me')
  me(@CurrentActor() actor: Actor) {
    return this.auth.me(actor.userId);
  }
}
