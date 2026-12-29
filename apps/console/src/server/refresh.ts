import type { Tokens } from '@sportex/shared';

/** How long requests that still carry the old token get the same answer. */
const KEEP_MS = 30_000;

/**
 * A refresh token works once. Requests that arrive together all carry the same one, so they share
 * a single refresh. `null` means that the session is over.
 */
export function createRefresher(renew: (refreshToken: string) => Promise<Tokens | null>) {
  const running = new Map<string, Promise<Tokens | null>>();
  return (refreshToken: string) => {
    let result = running.get(refreshToken);
    if (!result) {
      result = renew(refreshToken);
      running.set(refreshToken, result);
      result.then(
        () => setTimeout(() => running.delete(refreshToken), KEEP_MS).unref(),
        // A lost connection says nothing about the session, so the next request tries again.
        () => running.delete(refreshToken),
      );
    }
    return result;
  };
}

/** True when the token has less than half a minute left. */
export function expiresSoon(accessToken: string, now = Date.now()) {
  try {
    const { exp } = JSON.parse(
      Buffer.from(accessToken.split('.')[1] ?? '', 'base64url').toString(),
    ) as { exp?: number };
    return !exp || exp * 1000 - now < 30_000;
  } catch {
    return true;
  }
}
