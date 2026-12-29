import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  Logger,
} from '@nestjs/common';
import type { ApiErrorBody, ErrorCode } from '@sportex/shared';
import type { Response } from 'express';
import { ApiException } from './api-exception.js';

const codeByStatus: Record<number, ErrorCode> = {
  400: 'VALIDATION_FAILED',
  401: 'UNAUTHENTICATED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  429: 'RATE_LIMITED',
};

/** Gives every error the shape { code, message, fields? } and hides internal details. */
@Catch()
export class ErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(ErrorFilter.name);

  catch(error: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    if (error instanceof ApiException) {
      response.status(error.getStatus()).json(error.getResponse());
      return;
    }
    if (error instanceof HttpException && error.getStatus() < 500) {
      const status = error.getStatus();
      const body: ApiErrorBody = {
        code: codeByStatus[status] ?? 'VALIDATION_FAILED',
        message: error.message,
      };
      response.status(status).json(body);
      return;
    }
    this.logger.error(error instanceof Error ? error.stack : error);
    const body: ApiErrorBody = {
      code: 'INTERNAL',
      message: 'Something went wrong. Please try again.',
    };
    response.status(500).json(body);
  }
}
