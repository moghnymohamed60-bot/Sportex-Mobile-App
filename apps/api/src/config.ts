import { z } from 'zod';
import type { PaymobConfig } from './payments/paymob.provider.js';

const DEV_SECRET_PREFIX = 'dev-only';

interface PaymobEnv {
  PAYMOB_SECRET_KEY?: string;
  PAYMOB_PUBLIC_KEY?: string;
  PAYMOB_HMAC_SECRET?: string;
  PAYMOB_CARD_INTEGRATION_ID?: number;
  PAYMOB_WALLET_INTEGRATION_ID?: number;
}

/** `null` when any part is missing. */
export function paymobConfig(env: PaymobEnv): PaymobConfig | null {
  const secretKey = env.PAYMOB_SECRET_KEY;
  const publicKey = env.PAYMOB_PUBLIC_KEY;
  const hmacSecret = env.PAYMOB_HMAC_SECRET;
  const cardIntegrationId = env.PAYMOB_CARD_INTEGRATION_ID;
  const walletIntegrationId = env.PAYMOB_WALLET_INTEGRATION_ID;
  if (!secretKey || !publicKey || !hmacSecret || !cardIntegrationId || !walletIntegrationId) {
    return null;
  }
  return { secretKey, publicKey, hmacSecret, cardIntegrationId, walletIntegrationId };
}

const schema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().default(3000),
    DATABASE_URL: z.url({ protocol: /^mysql$/ }),
    JWT_SECRET: z.string().min(32),
    SMTP_URL: z.url({ protocol: /^smtps?$/ }).optional(),
    /** Development only. Emails become text files in this folder instead of being sent. */
    MAIL_DIR: z.string().optional(),
    MAIL_FROM: z.string().default('Sportex <no-reply@sportex.local>'),
    /** Where the links in emails open: the web build in development, a universal link in production. */
    APP_URL: z.url().transform((url) => url.replace(/\/$/, '')),
    /** The web console, which doctors, admins and gate staff use. */
    CONSOLE_URL: z
      .url()
      .default('http://localhost:3001')
      .transform((url) => url.replace(/\/$/, '')),
    /** This API as phones and the payment provider reach it. */
    API_URL: z.url().transform((url) => url.replace(/\/$/, '')),
    /** Browser origins that may call the API, separated by commas. */
    CORS_ORIGINS: z
      .string()
      .default('')
      .transform((value) => value.split(',').filter(Boolean)),
    /**
     * Rate limits need the caller's real address. Either how many proxies stand in front of the
     * API, or whose word counts, such as `uniquelocal` for everything on a private network.
     */
    TRUST_PROXY: z
      .string()
      .default('0')
      .transform((value) => (/^\d+$/.test(value) ? Number(value) : value)),
    /** Development only. Uploaded files stay in this folder, and no S3 storage is needed. */
    STORAGE_DIR: z.string().optional(),
    S3_ENDPOINT: z.url().optional(),
    /** The address phones use for the same storage, when it differs from S3_ENDPOINT. */
    S3_PUBLIC_ENDPOINT: z.url().optional(),
    S3_REGION: z.string().default('us-east-1'),
    S3_BUCKET: z.string().default('sportex'),
    S3_ACCESS_KEY: z.string().default(''),
    S3_SECRET_KEY: z.string().default(''),
    /** The virus scanner for uploaded papers, such as tcp://clamav:3310. */
    CLAMAV_URL: z.url({ protocol: /^tcp$/ }).optional(),
    /** `mock` shows a demo payment page and moves no money. */
    PAYMENT_PROVIDER: z.enum(['mock', 'paymob']).default('mock'),
    PAYMOB_SECRET_KEY: z.string().optional(),
    PAYMOB_PUBLIC_KEY: z.string().optional(),
    PAYMOB_HMAC_SECRET: z.string().optional(),
    PAYMOB_CARD_INTEGRATION_ID: z.coerce.number().int().optional(),
    PAYMOB_WALLET_INTEGRATION_ID: z.coerce.number().int().optional(),
    /** Demo only. The app shows the club as if it were this moment, with the clock running on. */
    DEMO_NOW: z.iso.datetime({ offset: true }).optional(),
  })
  .refine((env) => env.NODE_ENV !== 'production' || !env.JWT_SECRET.startsWith(DEV_SECRET_PREFIX), {
    path: ['JWT_SECRET'],
    message: 'The development secret must not be used in production',
  })
  .refine((env) => env.NODE_ENV !== 'production' || !env.APP_URL.startsWith('http:'), {
    path: ['APP_URL'],
    message: 'Must use HTTPS in production',
  })
  .refine((env) => env.NODE_ENV !== 'production' || !env.CONSOLE_URL.startsWith('http:'), {
    path: ['CONSOLE_URL'],
    message: 'Must use HTTPS in production',
  })
  .refine((env) => env.NODE_ENV !== 'production' || !env.API_URL.startsWith('http:'), {
    path: ['API_URL'],
    message: 'Must use HTTPS in production',
  })
  .refine((env) => env.NODE_ENV !== 'production' || env.PAYMENT_PROVIDER !== 'mock', {
    path: ['PAYMENT_PROVIDER'],
    message: 'The demo provider confirms bookings without money',
  })
  .refine((env) => env.NODE_ENV !== 'production' || env.CLAMAV_URL, {
    path: ['CLAMAV_URL'],
    message: 'Uploads must be scanned in production',
  })
  .refine((env) => env.SMTP_URL || env.MAIL_DIR, {
    path: ['SMTP_URL'],
    message: 'Set a mail server, or MAIL_DIR in development',
  })
  .refine((env) => env.STORAGE_DIR || (env.S3_ACCESS_KEY && env.S3_SECRET_KEY), {
    path: ['S3_ACCESS_KEY'],
    message: 'Set the S3 keys, or STORAGE_DIR in development',
  })
  .refine((env) => env.NODE_ENV !== 'production' || !env.MAIL_DIR, {
    path: ['MAIL_DIR'],
    message: 'Must not be set in production',
  })
  .refine((env) => env.NODE_ENV !== 'production' || !env.STORAGE_DIR, {
    path: ['STORAGE_DIR'],
    message: 'Must not be set in production',
  })
  .refine((env) => env.PAYMENT_PROVIDER !== 'paymob' || paymobConfig(env) !== null, {
    path: ['PAYMENT_PROVIDER'],
    message: 'Paymob needs its keys and both integration ids',
  })
  .refine((env) => env.NODE_ENV !== 'production' || !env.DEMO_NOW, {
    path: ['DEMO_NOW'],
    message: 'Must not be set in production',
  });

export type Config = z.infer<typeof schema>;

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const result = schema.safeParse(env);
  if (!result.success) throw new Error(`Invalid environment:\n${z.prettifyError(result.error)}`);
  return result.data;
}
