import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import { z } from 'zod';
import { ZodPipe } from './zod.pipe.js';

const HeaderKey = createParamDecorator((_data: unknown, context: ExecutionContext) =>
  context.switchToHttp().getRequest<Request>().header('idempotency-key'),
);
/** The same key always gives the same result, so a lost answer can be asked for again. */
export const IdempotencyKey = () => HeaderKey(new ZodPipe(z.uuid()));
