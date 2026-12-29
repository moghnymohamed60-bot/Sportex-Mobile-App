import {
  infiniteQueryOptions,
  queryOptions,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';
import { api } from '../auth/session';

const pages = {
  initialPageParam: undefined as string | undefined,
  getNextPageParam: (last: { next: string | null }) => last.next ?? undefined,
};

/** The server data of the member area. */
export const queries = {
  home: queryOptions({ queryKey: ['home'], queryFn: api.member.home }),
  services: queryOptions({ queryKey: ['services'], queryFn: api.member.services }),
  schedule: (day?: string) =>
    queryOptions({
      queryKey: ['schedule', day ?? null],
      queryFn: () => api.member.schedule(day),
    }),
  dashboard: (team?: string) =>
    queryOptions({
      queryKey: ['dashboard', team ?? null],
      queryFn: () => api.member.dashboard(team),
    }),
  standings: (team?: string) =>
    queryOptions({
      queryKey: ['standings', team ?? null],
      queryFn: () => api.member.standings(team),
    }),
  profile: queryOptions({ queryKey: ['profile'], queryFn: api.member.profile }),
  courts: queryOptions({ queryKey: ['courts'], queryFn: api.courts.list }),
  courtTimes: (id: string) =>
    queryOptions({
      queryKey: ['courts', id],
      queryFn: () => api.courts.times(id),
      // Somebody else may book at any moment.
      staleTime: 0,
    }),
  booking: (id: string) =>
    queryOptions({ queryKey: ['booking', id], queryFn: () => api.bookings.get(id) }),
  paymentSummary: queryOptions({
    queryKey: ['payments', 'summary'],
    queryFn: api.payments.summary,
  }),
  payments: infiniteQueryOptions({
    queryKey: ['payments', 'list'],
    queryFn: ({ pageParam }) => api.payments.list(pageParam),
    ...pages,
  }),
  settings: queryOptions({ queryKey: ['settings'], queryFn: api.settings.get }),
  club: queryOptions({ queryKey: ['club'], queryFn: api.club }),
  announcement: (id: string) =>
    queryOptions({ queryKey: ['news', 'one', id], queryFn: () => api.news.get(id) }),
  news: infiniteQueryOptions({
    queryKey: ['news', 'list'],
    queryFn: ({ pageParam }) => api.news.list(pageParam),
    ...pages,
  }),
  notifications: infiniteQueryOptions({
    queryKey: ['notifications'],
    queryFn: ({ pageParam }) => api.notifications.list(pageParam),
    ...pages,
  }),
};

/** Marks one notification as read, or all of them without an id. */
export function useMarkRead() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string | undefined) =>
      id ? api.notifications.read(id) : api.notifications.readAll(),
    // The unread count is also on Home and My profile.
    onSettled: () =>
      Promise.all(
        [queries.notifications, queries.home, queries.profile].map(({ queryKey }) =>
          client.invalidateQueries({ queryKey }),
        ),
      ),
  });
}
