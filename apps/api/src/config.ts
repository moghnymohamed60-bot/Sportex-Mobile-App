import { z } from 'zod';

const DEV_SECRET_PREFIX = 'dev-only';

const schema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().default(3000),
    DATABASE_URL: z.url({ protocol: /^mysql$/ }),
    JWT_SECRET: z.string().min(32),
    SMTP_URL: z.url({ protocol: /^smtps?$/ }),
    MAIL_FROM: z.string().default('Sportex <no-reply@sportex.local>'),
    /** Where the links in emails open: the web build in development, a universal link in production. */
    APP_URL: z.url().transform((url) => url.replace(/\/$/, '')),
    /** Browser origins that may call the API, separated by commas. */
    CORS_ORIGINS: z
      .string()
      .default('')
      .transform((value) => value.split(',').filter(Boolean)),
    /** How many proxies stand in front of the API. Rate limits need the caller's real address. */
    TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  })
  .refine((env) => env.NODE_ENV !== 'production' || !env.JWT_SECRET.startsWith(DEV_SECRET_PREFIX), {
    path: ['JWT_SECRET'],
    message: 'The development secret must not be used in production',
  })
  .refine((env) => env.NODE_ENV !== 'production' || !env.APP_URL.startsWith('http:'), {
    path: ['APP_URL'],
    message: 'Must use HTTPS in production',
  });

export type Config = z.infer<typeof schema>;

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const result = schema.safeParse(env);
  if (!result.success) throw new Error(`Invalid environment:\n${z.prettifyError(result.error)}`);
  return result.data;
}
