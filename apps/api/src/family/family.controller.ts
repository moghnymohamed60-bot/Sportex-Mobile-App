import { Body, Controller, Delete, Get, HttpCode, Inject, Param, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import {
  addFamilySchema,
  findFamilySchema,
  type AddFamilyInput,
  type FindFamilyInput,
} from '@sportex/shared';
import { type Actor, CurrentActor, Roles } from '../auth/access.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { FamilyService } from './family.service.js';

/** Few tries, because a birth date can be guessed. */
const Guarded = () => Throttle({ default: { limit: 10, ttl: 60 * 60_000 } });

@Roles('MEMBER')
@Controller('family')
export class FamilyController {
  constructor(@Inject(FamilyService) private readonly family: FamilyService) {}

  @Get()
  list(@CurrentActor() actor: Actor) {
    return this.family.list(actor);
  }

  @Guarded()
  @HttpCode(200)
  @Post('find')
  find(@CurrentActor() actor: Actor, @Body(new ZodPipe(findFamilySchema)) body: FindFamilyInput) {
    return this.family.find(actor, body);
  }

  @Guarded()
  @Post()
  add(@CurrentActor() actor: Actor, @Body(new ZodPipe(addFamilySchema)) body: AddFamilyInput) {
    return this.family.add(actor, body);
  }

  @Get(':id')
  record(@CurrentActor() actor: Actor, @Param('id') id: string) {
    return this.family.record(actor, id);
  }

  @HttpCode(204)
  @Delete(':id')
  remove(@CurrentActor() actor: Actor, @Param('id') id: string) {
    return this.family.remove(actor, id);
  }
}
