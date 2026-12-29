import {
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import {
  answerSchema,
  askDoctorSchema,
  caseQuerySchema,
  planDraftSchema,
  planSchema,
  recoveryQuerySchema,
  saveDiagnosisSchema,
  setClearanceSchema,
  taskDoneSchema,
  type CaseQuery,
  type ClearanceStatus,
  type PlanDraft,
  type SaveDiagnosisInput,
} from '@sportex/shared';
import { type Actor, CurrentActor, Roles } from '../auth/access.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { DoctorService } from './doctor.service.js';
import { RecoveryService } from './recovery.service.js';

/** Only doctors. The coach and the admin have no way in here. */
@Roles('DOCTOR')
@Controller('doctor')
export class DoctorController {
  constructor(@Inject(DoctorService) private readonly doctor: DoctorService) {}

  @Get('desk')
  desk(@CurrentActor() actor: Actor) {
    return this.doctor.desk(actor);
  }

  @Get('cases')
  cases(@CurrentActor() actor: Actor, @Query(new ZodPipe(caseQuerySchema)) query: CaseQuery) {
    return this.doctor.cases(actor, query);
  }

  @Get('reports/:id')
  report(@CurrentActor() actor: Actor, @Param('id') id: string) {
    return this.doctor.report(actor, id);
  }

  @HttpCode(200)
  @Post('reports/:id/case')
  start(@CurrentActor() actor: Actor, @Param('id') id: string) {
    return this.doctor.start(actor, id);
  }

  @Get('cases/:id')
  get(@CurrentActor() actor: Actor, @Param('id') id: string) {
    return this.doctor.get(actor, id);
  }

  @Put('cases/:id/diagnosis')
  diagnose(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body(new ZodPipe(saveDiagnosisSchema)) body: SaveDiagnosisInput,
  ) {
    return this.doctor.diagnose(actor, id, body);
  }

  @Put('cases/:id/plan')
  saveDraft(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body(new ZodPipe(planDraftSchema)) body: PlanDraft,
  ) {
    return this.doctor.saveDraft(actor, id, body);
  }

  @HttpCode(200)
  @Post('cases/:id/plan/send')
  sendPlan(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body(new ZodPipe(planSchema)) body: PlanDraft,
  ) {
    return this.doctor.sendPlan(actor, id, body);
  }

  @HttpCode(200)
  @Post('cases/:id/clearance')
  setClearance(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body(new ZodPipe(setClearanceSchema)) { status }: { status: ClearanceStatus },
  ) {
    return this.doctor.setClearance(actor, id, status);
  }

  @HttpCode(204)
  @Post('questions/:id/answer')
  answer(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body(new ZodPipe(answerSchema)) { answer }: { answer: string },
  ) {
    return this.doctor.answer(actor, id, answer);
  }
}

@Roles('MEMBER')
@Controller('recovery')
export class RecoveryController {
  constructor(@Inject(RecoveryService) private readonly recovery: RecoveryService) {}

  @Get()
  get(
    @CurrentActor() actor: Actor,
    @Query(new ZodPipe(recoveryQuerySchema)) { member }: { member?: string },
  ) {
    return this.recovery.get(actor, member);
  }

  @HttpCode(204)
  @Post('plans/:id/acknowledge')
  acknowledge(@CurrentActor() actor: Actor, @Param('id') id: string) {
    return this.recovery.acknowledge(actor, id);
  }

  @HttpCode(204)
  @Put('plans/:id/tasks/:index')
  task(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Param('index', ParseIntPipe) index: number,
    @Body(new ZodPipe(taskDoneSchema)) { done }: { done: number },
  ) {
    return this.recovery.setTask(actor, id, index, done);
  }

  @Throttle({ default: { limit: 20, ttl: 60 * 60_000 } })
  @HttpCode(204)
  @Post('plans/:id/questions')
  ask(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body(new ZodPipe(askDoctorSchema)) { question }: { question: string },
  ) {
    return this.recovery.ask(actor, id, question);
  }
}
