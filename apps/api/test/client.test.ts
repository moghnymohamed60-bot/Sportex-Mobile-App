import { ApiError, createApiClient, type Tokens } from '@sportex/shared';
import { expect, it } from 'vitest';
import { z } from 'zod';

function setup(answer: (path: string, token: string | null, body: string) => [number, unknown]) {
  let tokens: Tokens | null = { accessToken: 'old', refreshToken: 'r1' };
  const calls: string[] = [];
  const client = createApiClient({
    baseUrl: 'http://api',
    tokens: { get: () => tokens, set: (next) => void (tokens = next) },
    fetch: async (url, init) => {
      const path = String(url).replace('http://api', '');
      calls.push(path);
      const token = new Headers(init?.headers).get('authorization');
      const [status, body] = answer(path, token, String(init?.body));
      return new Response(JSON.stringify(body), { status });
    },
  });
  return { client, calls, tokens: () => tokens };
}
const thing = z.object({ ok: z.boolean() });
const expired = { code: 'UNAUTHENTICATED', message: 'x' };

it('refreshes once for requests that fail together, then repeats them', async () => {
  const { client, calls, tokens } = setup((path, token) => {
    if (path === '/auth/refresh') return [200, { accessToken: 'new', refreshToken: 'r2' }];
    return token === 'Bearer new' ? [200, { ok: true }] : [401, expired];
  });
  const results = await Promise.all([
    client.request('GET', '/a', thing),
    client.request('GET', '/b', thing),
  ]);
  expect(results).toEqual([{ ok: true }, { ok: true }]);
  expect(calls.filter((path) => path === '/auth/refresh')).toHaveLength(1);
  expect(tokens()?.refreshToken).toBe('r2');
});

it('clears the tokens when the refresh is refused', async () => {
  const { client, tokens } = setup(() => [401, expired]);
  await expect(client.request('GET', '/a', thing)).rejects.toMatchObject({
    code: 'UNAUTHENTICATED',
  });
  expect(tokens()).toBeNull();
});

it('keeps the tokens when the connection drops or the server fails', async () => {
  const failing = setup((path) => (path === '/auth/refresh' ? [500, 'oops'] : [401, expired]));
  await expect(failing.client.request('GET', '/a', thing)).rejects.toMatchObject({
    code: 'INTERNAL',
  });
  expect(failing.tokens()).not.toBeNull();

  const tokens = { get: () => null, set: () => {} };
  const offline = createApiClient({
    baseUrl: 'http://api',
    tokens,
    fetch: () => Promise.reject(new TypeError('Network request failed')),
  });
  const error = await offline.auth.me().catch((cause: unknown) => cause);
  expect(error).toBeInstanceOf(ApiError);
  expect(error).toMatchObject({ code: 'OFFLINE' });
});
