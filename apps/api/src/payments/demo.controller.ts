import { Body, Controller, Get, Inject, Param, Post, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { Public } from '../auth/access.js';
import { ApiException } from '../common/api-exception.js';
import type { Config } from '../config.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CONFIG } from '../tokens.js';
import { demoCards, MockPaymentProvider } from './mock.provider.js';
import { PaymentsService, returnQuery } from './payments.service.js';

const text = (value: unknown) => (typeof value === 'string' ? value : '');

/** The payment page of the demo provider. It exists only while that provider is in use. */
@Public()
@Controller('payments/demo')
export class DemoPaymentController {
  constructor(
    @Inject(CONFIG) private readonly config: Config,
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(PaymentsService) private readonly payments: PaymentsService,
  ) {}

  @Get(':id')
  async page(
    @Param('id') id: string,
    @Query() query: Record<string, unknown>,
    @Res() response: Response,
  ) {
    const { payment } = await this.find(id, query.key);
    const wallet = payment.method === 'WALLET';
    const amount = `EGP ${(payment.amountPiastres / 100).toLocaleString('en')}`;
    const field = (name: string, label: string, value: string, extra = '') =>
      `<label>${label}<input name="${name}" value="${value}" inputmode="numeric" autocomplete="off" ${extra}></label>`;
    const fields = wallet
      ? field('phone', 'Wallet number', '01001234567')
      : field('number', 'Card number', demoCards.approved.replace(/(.{4})(?=.)/g, '$1 ')) +
        `<div>${field('expiry', 'Expiry (MM/YY)', '12/30')}${field('cvc', 'Security code', '123')}</div>`;
    const hint = wallet
      ? 'Any Egyptian mobile number is approved. 01000000000 is declined.'
      : `The filled-in card is approved. ${demoCards.declined.replace(/(.{4})(?=.)/g, '$1 ')} is declined.`;
    // The phone frame of `pnpm xampp` shows this page too. A real payment page is never here.
    response.removeHeader('X-Frame-Options');
    response
      .setHeader(
        'Content-Security-Policy',
        `default-src 'none'; style-src 'unsafe-inline'; form-action 'self' ${this.config.APP_URL} sportex:`,
      )
      .type('html').send(`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>Demo payment</title>
<style>
body{margin:0;background:#f4f7fb;color:#101b2d;font:16px/1.5 system-ui,sans-serif}
main{max-width:400px;margin:auto;padding:32px 24px}
.note{background:#fff3dc;border-radius:12px;padding:12px 16px;font-size:14px}
h1{font-size:24px;margin:24px 0 4px}p{color:#56647a;margin:0 0 20px;font-size:14px}
form{background:#fff;border:1px solid #dde4ea;border-radius:16px;padding:20px;display:grid;gap:14px}
form div{display:grid;grid-template-columns:1fr 1fr;gap:12px}
label{font-size:14px;font-weight:600}
input{box-sizing:border-box;width:100%;min-height:48px;margin-top:4px;padding:0 14px;border:1px solid #8a97a8;border-radius:12px;font:inherit}
button{min-height:50px;border-radius:12px;font:inherit;font-weight:600;border:0;background:#176bff;color:#fff}
button.plain{background:none;color:#1257d6}
</style><main>
<div class="note"><strong>Demo payment.</strong> No money moves. Do not type a real card.</div>
<h1>Pay ${amount}</h1><p>${escape(payment.description)}</p>
<form method="post">${fields}
<button name="action" value="pay">Pay ${amount}</button>
<button class="plain" name="action" value="cancel" formnovalidate>Cancel</button>
</form><p style="margin-top:16px">${hint}</p></main></html>`);
  }

  @Post(':id')
  async submit(
    @Param('id') id: string,
    @Query() query: Record<string, unknown>,
    @Body() body: Record<string, unknown> | undefined,
    @Res() response: Response,
  ) {
    const { payment, provider } = await this.find(id, query.key);
    if (body?.action !== 'cancel') {
      const phone = text(body?.phone);
      const failure =
        payment.method === 'WALLET'
          ? /^01[0125]\d{8}$/.test(phone) && phone !== '01000000000'
            ? undefined
            : ('PAYMENT_FAILED' as const)
          : provider.checkCard(
              { number: text(body?.number), expiry: text(body?.expiry), cvc: text(body?.cvc) },
              new Date(),
            );
      const signed = provider.result(payment, failure);
      await this.payments.settle(provider.readWebhook(signed.body, signed.query));
    }
    const back = new URLSearchParams({
      to: query.to === 'web' ? 'web' : 'app',
      ...returnQuery(payment),
    });
    response.redirect(303, `${this.config.API_URL}/api/v1/payments/return?${back}`);
  }

  private async find(id: string, key: unknown) {
    const { provider } = this.payments;
    const known = provider instanceof MockPaymentProvider && provider.matches(id, key);
    const payment = known ? await this.prisma.unscoped.payment.findUnique({ where: { id } }) : null;
    if (!known || payment?.provider !== provider.name) {
      throw new ApiException('NOT_FOUND', 'This payment does not exist.');
    }
    return { payment, provider };
  }
}

const escape = (value: string) => value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
