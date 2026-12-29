import {
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  Post,
  Query,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { maxDocumentBytes, maxPhotoBytes } from '@sportex/shared';
import { SkipThrottle } from '@nestjs/throttler';
import type { Response } from 'express';
import { Public } from '../auth/access.js';
import { ApiException } from '../common/api-exception.js';
import { LocalStorageService } from './local-storage.service.js';
import { StorageService } from './storage.service.js';

/** Stands in for the storage server. It exists only while files are kept in STORAGE_DIR. */
@Public()
@SkipThrottle({ default: true, member: true })
@Controller('files')
export class FilesController {
  constructor(@Inject(StorageService) private readonly storage: LocalStorageService) {}

  @Post()
  @HttpCode(204)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: Math.max(maxPhotoBytes, maxDocumentBytes), files: 1 },
    }),
  )
  async upload(
    @Body() fields: Record<string, unknown> | undefined,
    @UploadedFile() file: { buffer: Uint8Array } | undefined,
  ) {
    if (!file || !(await this.storage.accept(fields ?? {}, file.buffer))) {
      throw new ApiException('FILE_INVALID', 'The upload was refused.');
    }
  }

  @Get()
  async download(@Query() query: Record<string, unknown>, @Res() response: Response) {
    const { key, expires, signature } = query;
    const file = await this.storage.open(String(key), String(expires), signature);
    if (!file) throw new ApiException('FORBIDDEN', 'This link does not work any more.');
    response
      .setHeader('Content-Type', file.contentType)
      .setHeader('Cache-Control', 'private, max-age=3600')
      // The app and the console show these pictures from their own addresses.
      .setHeader('Cross-Origin-Resource-Policy', 'cross-origin')
      .send(Buffer.from(file.body));
  }
}
