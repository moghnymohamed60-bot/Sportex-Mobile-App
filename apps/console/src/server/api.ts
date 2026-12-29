import 'server-only';
import {
  tokensSchema,
  type ApiErrorBody,
  type ErrorCode,
  type Role,
  type Tokens,
} from '@sportex/shared';
import { cookies } from 'next/headers';
import { env } from './env';
import { createRefresher } from './refresh';

/** Everyone else works in the mobile app. */
export const consoleRoles: readonly Role[] = ['DOCTOR', 'ADMIN', 'GATE'];

const TIMEOUT_MS = 15_000;
const MAX_BODY = 200_000;

export const failure = (status: number, code: ErrorCode, message: string) =>
  Response.json({ code, message } satisfies ApiErrorBody, {
    status,
    headers: { 'cache-control': 'no-store' },
  });

/** Only pages of the console may change something. The cookies are also SameSite=Strict. */
export const fromElsewhere = (request: Request) =>
  request.headers.get('origin') !== new URL(env.consoleUrl).origin;

/** A call from this server to the API, on behalf of the person whose browser asked. */
export function callApi(
  path: string,
  init: { method: string; body?: string; token?: string; request: Request },
) {
  const headers = new Headers({ accept: 'application/json' });
  if (init.body) headers.set('content-type', 'application/json');
  if (init.token) headers.set('authorization', `Bearer ${init.token}`);
  // Rate limits and the audit log need the person's address, not the address of this server.
  for (const name of ['x-forwarded-for', 'user-agent', 'idempotency-key']) {
    const value = init.request.headers.get(name);
    if (value) headers.set(name, value);
  }
  return fetch(`${env.apiUrl}/api/v1${path}`, {
    method: init.method,
    headers,
    body: init.body || undefined,
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
}

/** The body as text, or null when it is too big for any form here. */
export async function bodyOf(request: Request) {
  if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY) return null;
  const body = await request.text();
  return body.length > MAX_BODY ? null : body;
}

/** `__Host-` makes browsers refuse the cookie from other hosts, and needs HTTPS. */
const cookieName = (name: string) =>
  env.consoleUrl.startsWith('https:') ? `__Host-sx-${name}` : `sx-${name}`;

export async function readSession(): Promise<Tokens | null> {
  const jar = await cookies();
  const refreshToken = jar.get(cookieName('refresh'))?.value;
  if (!refreshToken) return null;
  return { refreshToken, accessToken: jar.get(cookieName('access'))?.value ?? '' };
}

/** The tokens never reach the scripts of the page. */
export async function writeSession(tokens: Tokens | null) {
  const jar = await cookies();
  const secure = env.consoleUrl.startsWith('https:');
  for (const [name, value] of [
    ['access', tokens?.accessToken],
    ['refresh', tokens?.refreshToken],
  ] as const) {
    // Without an age the cookies end with the browser, because staff may share a computer.
    const options = { httpOnly: true, sameSite: 'strict', secure, path: '/' } as const;
    if (value) jar.set(cookieName(name), value, options);
    else jar.set(cookieName(name), '', { ...options, maxAge: 0 });
  }
}

export const refreshSession = createRefresher(async (refreshToken) => {
  const response = await fetch(`${env.apiUrl}/api/v1/auth/refresh`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
    cache: 'no-store',
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (response.status === 401) return null;
  if (!response.ok) throw new Error(`Refresh failed with ${response.status}`);
  return tokensSchema.parse(await response.json());
});
