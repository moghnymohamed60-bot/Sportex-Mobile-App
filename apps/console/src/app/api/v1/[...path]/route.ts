import { allowedPath } from '@/server/allowed';
import {
  bodyOf,
  callApi,
  failure,
  fromElsewhere,
  readSession,
  refreshSession,
  writeSession,
} from '@/server/api';
import { expiresSoon } from '@/server/refresh';

/** Passes a call on to the API and adds the access token, which the browser never sees. */
async function forward(request: Request) {
  const url = new URL(request.url);
  const path = allowedPath(url.pathname);
  if (!path) return failure(404, 'NOT_FOUND', 'Not found.');
  if (request.method !== 'GET' && fromElsewhere(request)) {
    return failure(403, 'FORBIDDEN', 'This request did not come from the console.');
  }
  const body = request.method === 'GET' ? '' : await bodyOf(request);
  if (body === null) return failure(413, 'VALIDATION_FAILED', 'This is too long.');

  const call = (token?: string) =>
    callApi(path + url.search, { method: request.method, body, token, request });

  try {
    let session = await readSession();
    let fresh = false;
    if (session && expiresSoon(session.accessToken)) {
      session = await refreshSession(session.refreshToken);
      await writeSession(session);
      fresh = true;
    }
    let response = await call(session?.accessToken);
    if (response.status === 401 && session && !fresh) {
      session = await refreshSession(session.refreshToken);
      await writeSession(session);
      if (session) response = await call(session.accessToken);
    }
    const headers = new Headers({ 'cache-control': 'no-store' });
    for (const name of ['content-type', 'retry-after']) {
      const value = response.headers.get(name);
      if (value) headers.set(name, value);
    }
    const text = response.status === 204 ? null : await response.text();
    return new Response(text, { status: response.status, headers });
  } catch (error) {
    console.error('The API did not answer', error instanceof Error ? error.message : '');
    return failure(502, 'INTERNAL', 'The club’s server did not answer.');
  }
}

export { forward as DELETE, forward as GET, forward as PATCH, forward as POST, forward as PUT };
