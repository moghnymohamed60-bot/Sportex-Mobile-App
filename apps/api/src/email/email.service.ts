import { Inject, Injectable } from '@nestjs/common';
import { createTransport } from 'nodemailer';
import type { Config } from '../config.js';
import { CONFIG } from '../tokens.js';

export interface Email {
  to: string;
  subject: string;
  text: string;
}

/** The rest of the API depends on this class, so the provider can change here alone. */
export abstract class EmailService {
  abstract send(email: Email): Promise<void>;
}

@Injectable()
export class SmtpEmailService extends EmailService {
  private readonly transport;

  constructor(@Inject(CONFIG) private readonly config: Config) {
    super();
    this.transport = createTransport(config.SMTP_URL);
  }

  async send(email: Email) {
    await this.transport.sendMail({ from: this.config.MAIL_FROM, ...email });
  }
}
