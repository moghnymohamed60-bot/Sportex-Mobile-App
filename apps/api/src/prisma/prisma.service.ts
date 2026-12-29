import { Inject, Injectable, type OnApplicationShutdown } from '@nestjs/common';
import type { Config } from '../config.js';
import { CONFIG } from '../tokens.js';
import { createPrismaClient } from './client.js';
import { forClub } from './for-club.js';

@Injectable()
export class PrismaService implements OnApplicationShutdown {
  /** Unscoped. Only for auth, health checks and jobs that work across clubs. */
  readonly unscoped;

  constructor(@Inject(CONFIG) config: Config) {
    this.unscoped = createPrismaClient(config.DATABASE_URL);
  }

  forClub(clubId: string) {
    return forClub(this.unscoped, clubId);
  }

  async onApplicationShutdown() {
    await this.unscoped.$disconnect();
  }
}
