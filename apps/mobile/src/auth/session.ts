import {
  ApiError,
  createApiClient,
  type ChangePasswordInput,
  type LoginResponse,
  type SessionUser,
  type Tokens,
} from '@sportex/shared';
import { create } from 'zustand';
import { biometrics } from '../lib/biometrics';
import { devicePrefs } from '../lib/device-prefs';
import { phoneCalendar } from '../lib/phone-calendar';
import { removePdfs } from '../lib/print-pdf';
import { push } from '../lib/push';
import { queryClient } from '../lib/query-client';
import { tokenStorage } from './token-storage';

interface SessionState {
  /**
   * `offline` means that there is a saved login but it could not be checked.
   * `locked` waits for Face ID or a fingerprint.
   */
  status: 'loading' | 'out' | 'in' | 'offline' | 'locked';
  user: SessionUser | null;
  restore: () => Promise<void>;
  signIn: (login: LoginResponse) => Promise<void>;
  signOut: () => Promise<void>;
  /** Opens the app after Face ID or a fingerprint. */
  unlock: (prompt: string) => Promise<void>;
  changePassword: (input: ChangePasswordInput) => Promise<void>;
}

let tokens: Tokens | null = null;
let unlocked = false;

async function setTokens(next: Tokens | null) {
  tokens = next;
  if (next) await tokenStorage.save(next);
  else {
    await tokenStorage.clear();
    await phoneCalendar.remove();
    await devicePrefs.clear();
    // The next person on this phone must not see cached data.
    removePdfs();
    queryClient.clear();
    useSession.setState({ status: 'out', user: null });
  }
}

export const api = createApiClient({
  baseUrl: process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1',
  tokens: { get: () => tokens, set: setTokens },
});

export const useSession = create<SessionState>((set, get) => ({
  status: 'loading',
  user: null,

  async restore() {
    set({ status: 'loading' });
    tokens = await tokenStorage.load();
    if (!tokens) return set({ status: 'out' });
    if (!unlocked && (await devicePrefs.load()).lock) return set({ status: 'locked' });
    try {
      set({ user: await api.auth.me(), status: 'in' });
    } catch (error) {
      // The client has already signed the person out if the login is no longer valid.
      if (error instanceof ApiError && error.code === 'UNAUTHENTICATED') return;
      set({ status: 'offline' });
    }
  },

  async unlock(prompt) {
    if (!(await biometrics.confirm(prompt))) return;
    unlocked = true;
    await get().restore();
  },

  async changePassword(input) {
    await setTokens(await api.auth.changePassword(input));
  },

  async signIn({ user, ...next }) {
    unlocked = true;
    await setTokens(next);
    set({ user, status: 'in' });
  },

  async signOut() {
    const refreshToken = tokens?.refreshToken;
    // This phone must stop getting messages meant for the person who leaves.
    if (tokens) await push.unregister(api.pushTokens.remove);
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
