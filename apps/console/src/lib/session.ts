'use client';
import type { Role } from '@sportex/shared';
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { api } from './client';
import { clubFormat } from './format';
import { sessionKey } from './query-client';

/** Where each role starts. */
export const homeOf = (role: Role) =>
  role === 'DOCTOR' ? '/doctor' : role === 'ADMIN' ? '/admin' : '/gate';

export const useSession = () =>
  useQuery({ queryKey: sessionKey, queryFn: () => api.auth.me(), staleTime: 5 * 60_000 });

/** Dates and times as the club writes them. */
export function useFormat() {
  const timeZone = useSession().data?.club.timezone ?? 'Africa/Cairo';
  return useMemo(() => clubFormat(timeZone), [timeZone]);
}

/** The page to open after the login. Only pages of the console count. */
export const safeNext = (next: string | null) =>
  next && /^\/(doctor|admin|gate|notifications)([/?]|$)/.test(next) ? next : null;
