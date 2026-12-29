import { loginResultSchema } from '@sportex/shared';
import {
  bodyOf,
  callApi,
  consoleRoles,
  failure,
  fromElsewhere,
  readSession,
  writeSession,
} from '@/server/api';

const steps: Record<string, string> = { login: '/auth/login', code: '/auth/login/code' };

/** Logs in and out. The tokens go into cookies and only the person goes back to the page. */
export async function POST(request: Request, context: RouteContext<'/api/session/[action]'>) {
  const { action } = await context.params;
  if (fromElsewhere(request)) {
    return failure(403, 'FORBIDDEN', 'This request did not come from the console.');
  }
  try {
    if (action === 'logout') {
      const session = await readSession();
      await writeSession(null);
      if (session) await end(session.refreshToken, request);
      return new Response(null, { status: 204 });
    }
    const path = Object.hasOwn(steps, action) ? steps[action] : undefined;
    if (!path) return failure(404, 'NOT_FOUND', 'Not found.');

    const body = await bodyOf(request);
    if (body === null) return failure(413, 'VALIDATION_FAILED', 'This is too long.');
    const response = await callApi(path, { method: 'POST', body, request });
    const json: unknown = await response.json();
    if (!response.ok) return Response.json(json, { status: response.status });

    const result = loginResultSchema.parse(json);
    if ('loginId' in result) return Response.json(result);
    if (!consoleRoles.includes(result.user.role)) {
      await end(result.refreshToken, request);
      return failure(403, 'FORBIDDEN', 'This account works in the mobile app.');
    }
    await writeSession(result);
    return Response.json({ user: result.user });
  } catch (error) {
    console.error('The API did not answer', error instanceof Error ? error.message : '');
    return failure(502, 'INTERNAL', 'The club’s server did not answer.');
  }
}

const end = (refreshToken: string, request: Request) =>
  callApi('/auth/logout', { method: 'POST', body: JSON.stringify({ refreshToken }), request });
