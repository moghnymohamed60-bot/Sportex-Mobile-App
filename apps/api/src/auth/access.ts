import {
  type CanActivate,
  createParamDecorator,
  type ExecutionContext,
  Inject,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { roles, type Role } from '@sportex/shared';
import type { Request } from 'express';
import { ApiException } from '../common/api-exception.js';
import { PrismaService } from '../prisma/prisma.service.js';

/** The logged-in person. `clubId` comes from the database, never from the request. */
export interface Actor {
  userId: string;
  clubId: string;
  role: Role;
}

const ACCESS = Symbol('ACCESS');

/** No login needed. */
export const Public = () => SetMetadata(ACCESS, 'public');
/** Only these roles. Every route needs either this, `AnyRole` or `Public`. */
export const Roles = (...allowed: [Role, ...Role[]]) => SetMetadata(ACCESS, allowed);
export const AnyRole = () => SetMetadata(ACCESS, roles);

export const CurrentActor = createParamDecorator(
  (_: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<Request & { actor?: Actor }>().actor,
);

@Injectable()
export class AccessGuard implements CanActivate {
  constructor(
    @Inject(Reflector) private readonly reflector: Reflector,
    @Inject(JwtService) private readonly jwt: JwtService,
    @Inject(PrismaService) private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const access = this.reflector.getAllAndOverride<'public' | readonly Role[] | undefined>(
      ACCESS,
      [context.getHandler(), context.getClass()],
    );
    if (access === 'public') return true;

    const request = context.switchToHttp().getRequest<Request & { actor?: Actor }>();
    const actor = await this.identify(request.headers.authorization);
    // A route with no decorator is closed to everyone.
    if (!access?.includes(actor.role)) {
      throw new ApiException('FORBIDDEN', 'You do not have access to this.');
    }
    request.actor = actor;
    return true;
  }

  private async identify(header: string | undefined): Promise<Actor> {
    const token = header?.match(/^Bearer (.+)$/)?.[1];
    if (token) {
      const payload = await this.jwt.verifyAsync<{ sub: string }>(token).catch(() => null);
      // Read on every request, so a removed account or a changed role takes effect at once.
      const user =
        payload &&
        (await this.prisma.unscoped.user.findFirst({
          where: { id: payload.sub, status: 'ACTIVE', deletedAt: null, club: { isActive: true } },
          select: { id: true, clubId: true, role: true },
        }));
      if (user) return { userId: user.id, clubId: user.clubId, role: user.role };
    }
    throw new ApiException('UNAUTHENTICATED', 'Please log in again.');
  }
}
