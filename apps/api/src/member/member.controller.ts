import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Inject,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import {
  deleteAccountSchema,
  pageQuerySchema,
  photoUploadSchema,
  scheduleQuerySchema,
  setPhotoSchema,
  teamQuerySchema,
  updateSettingsSchema,
  type PageQuery,
  type PhotoType,
  type UpdateSettingsInput,
} from '@sportex/shared';
import { type Actor, AnyRole, CurrentActor, Roles } from '../auth/access.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { AccountService } from './account.service.js';
import { ExportService } from './export.service.js';
import { HomeService } from './home.service.js';
import { NewsService } from './news.service.js';
import { TrainingService } from './training.service.js';

const MINUTE = 60_000;

/** What a member sees and changes about themselves. */
@Roles('MEMBER')
@Controller()
export class MemberController {
  constructor(
    @Inject(HomeService) private readonly homes: HomeService,
    @Inject(TrainingService) private readonly training: TrainingService,
    @Inject(AccountService) private readonly account: AccountService,
    @Inject(ExportService) private readonly exports: ExportService,
  ) {}

  @Get('home')
  home(@CurrentActor() actor: Actor) {
    return this.homes.home(actor);
  }

  @Get('services')
  services(@CurrentActor() actor: Actor) {
    return this.homes.services(actor);
  }

  @Get('schedule')
  schedule(
    @CurrentActor() actor: Actor,
    @Query(new ZodPipe(scheduleQuerySchema)) { day }: { day?: string },
  ) {
    return this.training.schedule(actor, day);
  }

  @Get('dashboard')
  dashboard(
    @CurrentActor() actor: Actor,
    @Query(new ZodPipe(teamQuerySchema)) { team }: { team?: string },
  ) {
    return this.training.dashboard(actor, team);
  }

  @Get('standings')
  standings(
    @CurrentActor() actor: Actor,
    @Query(new ZodPipe(teamQuerySchema)) { team }: { team?: string },
  ) {
    return this.training.standings(actor, team);
  }

  @Get('members/me')
  profile(@CurrentActor() actor: Actor) {
    return this.account.profile(actor);
  }

  @Throttle({ default: { limit: 20, ttl: 15 * MINUTE } })
  @HttpCode(200)
  @Post('members/me/photo-upload')
  photoUpload(
    @CurrentActor() actor: Actor,
    @Body(new ZodPipe(photoUploadSchema)) { contentType }: { contentType: PhotoType },
  ) {
    return this.account.photoUpload(actor, contentType);
  }

  @HttpCode(204)
  @Put('members/me/photo')
  setPhoto(
    @CurrentActor() actor: Actor,
    @Body(new ZodPipe(setPhotoSchema)) { key }: { key: string },
  ) {
    return this.account.setPhoto(actor, key);
  }

  @HttpCode(204)
  @Delete('members/me/photo')
  removePhoto(@CurrentActor() actor: Actor) {
    return this.account.removePhoto(actor);
  }

  @Throttle({ default: { limit: 5, ttl: 15 * MINUTE } })
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @Post('members/me/export')
  exportData(
    @CurrentActor() actor: Actor,
    @Body(new ZodPipe(deleteAccountSchema)) { password }: { password: string },
  ) {
    return this.exports.export(actor, password);
  }

  @Throttle({ default: { limit: 5, ttl: 15 * MINUTE } })
  @HttpCode(204)
  @Post('members/me/delete')
  deleteAccount(
    @CurrentActor() actor: Actor,
    @Body(new ZodPipe(deleteAccountSchema)) { password }: { password: string },
  ) {
    return this.account.requestDeletion(actor, password);
  }
}

/** Shared by members and staff. */
@AnyRole()
@Controller()
export class NewsController {
  constructor(
    @Inject(NewsService) private readonly news: NewsService,
    @Inject(AccountService) private readonly account: AccountService,
  ) {}

  @Get('announcements')
  announcements(
    @CurrentActor() actor: Actor,
    @Query(new ZodPipe(pageQuerySchema)) page: PageQuery,
  ) {
    return this.news.announcements(actor, page);
  }

  @Get('announcements/:id')
  announcement(@CurrentActor() actor: Actor, @Param('id') id: string) {
    return this.news.announcement(actor, id);
  }

  @Get('notifications')
  notifications(
    @CurrentActor() actor: Actor,
    @Query(new ZodPipe(pageQuerySchema)) page: PageQuery,
  ) {
    return this.news.notifications(actor, page);
  }

  @HttpCode(204)
  @Post('notifications/read-all')
  readAll(@CurrentActor() actor: Actor) {
    return this.news.markRead(actor);
  }

  @HttpCode(204)
  @Post('notifications/:id/read')
  read(@CurrentActor() actor: Actor, @Param('id') id: string) {
    return this.news.markRead(actor, id);
  }

  @Get('settings')
  settings(@CurrentActor() actor: Actor) {
    return this.account.settings(actor);
  }

  @Patch('settings')
  updateSettings(
    @CurrentActor() actor: Actor,
    @Body(new ZodPipe(updateSettingsSchema)) body: UpdateSettingsInput,
  ) {
    return this.account.updateSettings(actor, body);
  }

  @Get('club')
  club(@CurrentActor() actor: Actor) {
    return this.account.club(actor);
  }
}
