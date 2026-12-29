import {
  apiErrorSchema,
  ApiError,
  createApiClient,
  sessionUserSchema,
  type LoginCodeInput,
  type LoginInput,
} from '@sportex/shared';
import { z } from 'zod';

/** The server of the console adds the login to each call, so there are no tokens here. */
export const api = createApiClient({
  baseUrl: '/api/v1',
  tokens: { get: () => null, set: () => undefined },
});

const loggedInSchema = z.object({ user: sessionUserSchema });
/** With two-step verification on, the password only leads to a code sent by email. */
const loginSchema = z.union([loggedInSchema, z.object({ loginId: z.string(), email: z.string() })]);

async function session(action: string, body: unknown = {}): Promise<unknown> {
  const response = await fetch(`/api/session/${action}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  }).catch(() => {
    throw new ApiError('OFFLINE', 'No connection.');
  });
  if (response.status === 204) return undefined;
  const json: unknown = await response.json().catch(() => undefined);
  if (response.ok) return json;
  const error = apiErrorSchema.safeParse(json);
  if (error.success) throw new ApiError(error.data.code, error.data.message, error.data.fields);
  throw new ApiError('INTERNAL', 'Something went wrong.');
}

export const login = async (input: LoginInput) => loginSchema.parse(await session('login', input));
export const loginCode = async (input: LoginCodeInput) =>
  loggedInSchema.parse(await session('code', input));
export const logout = () => session('logout');
