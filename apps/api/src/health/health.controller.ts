import { Controller, Get, Inject, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Controller('health')
export class HealthController {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  @Get()
  async check() {
    try {
      await this.prisma.unscoped.$queryRaw`SELECT 1`;
    } catch (cause) {
      throw new ServiceUnavailableException('Database unavailable', { cause });
    }
    return { status: 'ok' };
  }
}
