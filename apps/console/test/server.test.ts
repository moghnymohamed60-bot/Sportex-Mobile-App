import type { Tokens } from '@sportex/shared';
import { expect, it, vi } from 'vitest';
import { allowedPath } from '@/server/allowed';
import { createRefresher, expiresSoon } from '@/server/refresh';

it('shares one refresh between requests that carry the same token', async () => {
  const renew = vi.fn((token: string) =>
    Promise.resolve<Tokens>({ accessToken: 'a', refreshToken: `${token}+` }),
  );
  const refresh = createRefresher(renew);
  const [first, second] = await Promise.all([refresh('one'), refresh('one')]);
  // A request that left the browser before the new cookie arrived.
  const late = await refresh('one');
  expect([first, second, late].map((tokens) => tokens?.refreshToken)).toEqual([
    'one+',
    'one+',
    'one+',
  ]);
  await refresh('two');
  expect(renew).toHaveBeenCalledTimes(2);
});

it('tries again after a lost connection', async () => {
  const renew = vi
    .fn<(token: string) => Promise<Tokens | null>>()
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValue({ accessToken: 'a', refreshToken: 'b' });
  const refresh = createRefresher(renew);
  await expect(refresh('one')).rejects.toThrow('offline');
  await expect(refresh('one')).resolves.toMatchObject({ refreshToken: 'b' });
});

it('knows when an access token is about to run out', () => {
  const now = 1_800_000_000_000;
  const token = (seconds: number) =>
    `x.${Buffer.from(JSON.stringify({ exp: now / 1000 + seconds })).toString('base64url')}.y`;
  expect(expiresSoon(token(600), now)).toBe(false);
  expect(expiresSoon(token(10), now)).toBe(true);
  expect(expiresSoon('', now)).toBe(true);
  expect(expiresSoon('a.b.c', now)).toBe(true);
});

it.each([
  ['/api/v1/doctor/cases/1', '/doctor/cases/1'],
  ['/api/v1/admin/overview', '/admin/overview'],
  ['/api/v1/auth/me', '/auth/me'],
  ['/api/v1/auth/login', null],
  ['/api/v1/auth/refresh', null],
  ['/api/v1/recovery', null],
  ['/api/v1/administrator', null],
  ['/api/v1/club/other', null],
  ['/api/v1/doctor/%2e%2e/recovery', null],
  ['/api/v1/doctor/..%2Frecovery', null],
])('passes on only what the console uses: %s', (path, expected) => {
  expect(allowedPath(path)).toBe(expected);
});
