import {
  ApiError,
  createApiClient,
  type LoginResponse,
  type SessionUser,
  type Tokens,
} from '@sportex/shared';
import { create } from 'zustand';
import { queryClient } from '../lib/query-client';
import { tokenStorage } from './token-storage';

interface SessionState {
  /** `offline` means that there is a saved login but it could not be checked. */
  status: 'loading' | 'out' | 'in' | 'offline';
  user: SessionUser | null;
  restore: () => Promise<void>;
  signIn: (login: LoginResponse) => Promise<void>;
  signOut: () => Promise<void>;
}

let tokens: Tokens | null = null;

async function setTokens(next: Tokens | null) {
  tokens = next;
  if (next) await tokenStorage.save(next);
  else {
    await tokenStorage.clear();
    // The next person on this phone must not see cached data.
    queryClient.clear();
    useSession.setState({ status: 'out', user: null });
  }
}

export const api = createApiClient({
  baseUrl: process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1',
  tokens: { get: () => tokens, set: setTokens },
});

export const useSession = create<SessionState>((set) => ({
  status: 'loading',
  user: null,

  async restore() {
    set({ status: 'loading' });
    tokens = await tokenStorage.load();
    if (!tokens) return set({ status: 'out' });
    try {
      set({ user: await api.auth.me(), status: 'in' });
    } catch (error) {
      // The client has already signed the person out if the login is no longer valid.
      if (error instanceof ApiError && error.code === 'UNAUTHENTICATED') return;
      set({ status: 'offline' });
    }
  },

  async signIn({ user, ...next }) {
    await setTokens(next);
    set({ user, status: 'in' });
  },

  async signOut() {
    const refreshToken = tokens?.refreshToken;
    await setTokens(null);
    // Best effort. Offline, the token stays valid on the server until it expires.
    if (refreshToken) await api.auth.logout(refreshToken).catch(() => {});
  },
}));

/** Tells apart the areas of the app. Doctors, admins and gate staff use the web console. */
export function areaOf(user: SessionUser | null) {
  if (user?.role === 'MEMBER') return 'member';
  if (user?.role === 'COACH') return 'coach';
  return user ? 'console' : null;
}
