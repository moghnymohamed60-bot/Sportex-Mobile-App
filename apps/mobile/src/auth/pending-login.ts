import type { LoginInput } from '@sportex/shared';
import { create } from 'zustand';

/** A login that waits for its emailed code. Kept in memory only, because it holds the password. */
export const usePendingLogin = create<{ pending: (LoginInput & { loginId: string }) | null }>(
  () => ({ pending: null }),
);
