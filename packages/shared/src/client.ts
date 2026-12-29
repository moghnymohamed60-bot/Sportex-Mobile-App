import type { z } from 'zod';
import {
  loginResponseSchema,
  sessionUserSchema,
  tokensSchema,
  type LoginInput,
  type ResetPasswordInput,
  type Tokens,
} from './auth.js';
import { apiErrorSchema, type ErrorCode } from './errors.js';
import {
  clubListSchema,
  signupMemberSchema,
  signupStartedSchema,
  type CompleteSignupInput,
  type MembershipInput,
  type StartSignupInput,
} from './signup.js';

export class ApiError extends Error {
  constructor(
    /** OFFLINE means that no answer came back. */
    readonly code: ErrorCode | 'OFFLINE',
    message: string,
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export interface TokenStore {
  get(): Tokens | null;
  /** `null` means that the session ended and the person must log in again. */
  set(tokens: Tokens | null): void | Promise<void>;
}

export interface ClientOptions {
  /** For example `https://api.example.com/api/v1`. */
  baseUrl: string;
  tokens: TokenStore;
  fetch?: typeof fetch;
  timeoutMs?: number;
}

/** Typed calls to the API, shared by the mobile app and the console. */
export function createApiClient({
  baseUrl,
  tokens,
  timeoutMs = 15_000,
  ...options
}: ClientOptions) {
  const send = options.fetch ?? ((...args: Parameters<typeof fetch>) => fetch(...args));
  let refreshing: Promise<Tokens | null> | null = null;

  async function raw(method: string, path: string, body?: unknown, accessToken?: string) {
    const headers: Record<string, string> = {};
    if (body !== undefined) headers['content-type'] = 'application/json';
    if (accessToken) headers.authorization = `Bearer ${accessToken}`;
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), timeoutMs);
    try {
      const response = await send(`${baseUrl}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: abort.signal,
      });
      return { status: response.status, ok: response.ok, text: await response.text() };
    } catch {
      throw new ApiError('OFFLINE', 'No connection.');
    } finally {
      clearTimeout(timer);
    }
  }

  function read<T>(response: { ok: boolean; text: string }, schema: z.ZodType<T>): T {
    let json: unknown;
    try {
      json = response.text ? JSON.parse(response.text) : undefined;
    } catch {
      json = undefined;
    }
    if (response.ok) return schema.parse(json);
    const error = apiErrorSchema.safeParse(json);
    if (error.success) throw new ApiError(error.data.code, error.data.message, error.data.fields);
    throw new ApiError('INTERNAL', 'Something went wrong.');
  }

  /** Requests that fail together share one refresh, because each refresh token works once. */
  function refresh(): Promise<Tokens | null> {
    refreshing ??= (async () => {
      const current = tokens.get();
      if (!current) return null;
      const response = await raw('POST', '/auth/refresh', { refreshToken: current.refreshToken });
      if (response.status === 401) {
        await tokens.set(null);
        return null;
      }
      const next = read(response, tokensSchema);
      await tokens.set(next);
      return next;
    })().finally(() => {
      refreshing = null;
    });
    return refreshing;
  }

  async function request<T>(
    method: string,
    path: string,
    schema: z.ZodType<T>,
    body?: unknown,
  ): Promise<T> {
    const used = tokens.get()?.accessToken;
    let response = await raw(method, path, body, used);
    if (response.status === 401 && used) {
      const current = tokens.get();
      // Another request may have refreshed while this one was in flight.
      const next = current && current.accessToken !== used ? current : await refresh();
      if (next) response = await raw(method, path, body, next.accessToken);
    }
    return read(response, schema);
  }

  async function send204(path: string, body: unknown) {
    const response = await raw('POST', path, body);
    if (!response.ok) read(response, sessionUserSchema);
  }

  return {
    request,
    auth: {
      login: async (input: LoginInput) =>
        read(await raw('POST', '/auth/login', input), loginResponseSchema),
      logout: (refreshToken: string) => send204('/auth/logout', { refreshToken }),
      forgotPassword: (email: string) => send204('/auth/forgot-password', { email }),
      resetPassword: (input: ResetPasswordInput) => send204('/auth/reset-password', input),
      me: () => request('GET', '/auth/me', sessionUserSchema),
    },
    signup: {
      clubs: async () => read(await raw('GET', '/signup/clubs'), clubListSchema),
      verify: async (input: MembershipInput) =>
        read(await raw('POST', '/signup/verify', input), signupMemberSchema),
      start: async (input: StartSignupInput) =>
        read(await raw('POST', '/signup/start', input), signupStartedSchema),
      complete: (input: CompleteSignupInput) => send204('/signup/complete', input),
    },
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;
