import { Inject, Injectable } from '@nestjs/common';
import type { Config } from '../config.js';
import { CONFIG } from '../tokens.js';

/**
 * The time the club content is shown for. Logins, codes and tokens use the real time,
 * so a demo date never makes one of them last longer.
 */
@Injectable()
export class Clock {
  private readonly offset: number;

  constructor(@Inject(CONFIG) config: Config) {
    this.offset = config.DEMO_NOW ? Date.parse(config.DEMO_NOW) - Date.now() : 0;
  }

  now(): Date {
    return new Date(Date.now() + this.offset);
  }
}
