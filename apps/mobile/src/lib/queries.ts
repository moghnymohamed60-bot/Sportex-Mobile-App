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
  sports: queryOptions({ queryKey: ['sports'], queryFn: api.sports.list }),
  sportTeams: (id: string) =>
    queryOptions({ queryKey: ['sports', id], queryFn: () => api.sports.teams(id) }),
  joinOptions: (teamId: string) =>
    queryOptions({
      queryKey: ['join', teamId],
      queryFn: () => api.sports.joinOptions(teamId),
      // The last place may have gone.
      staleTime: 0,
    }),
  registration: (id: string) =>
    queryOptions({ queryKey: ['registration', id], queryFn: () => api.registrations.get(id) }),
  membership: queryOptions({ queryKey: ['membership'], queryFn: api.membership.overview }),
  membershipSwitch: queryOptions({
    queryKey: ['membership', 'switch'],
    queryFn: api.membership.switch,
  }),
  renewalOptions: queryOptions({ queryKey: ['renewals'], queryFn: api.renewals.options }),
  renewal: (id: string) =>
    queryOptions({ queryKey: ['renewals', id], queryFn: () => api.renewals.get(id) }),
  family: queryOptions({ queryKey: ['family'], queryFn: api.family.list }),
  familyRecord: (id: string) =>
    queryOptions({ queryKey: ['family', id], queryFn: () => api.family.record(id) }),
  visitors: queryOptions({ queryKey: ['visitors'], queryFn: api.visitors.list }),
  visitor: (id: string) =>
    queryOptions({
      queryKey: ['visitors', id],
      queryFn: () => api.visitors.get(id),
      // The club answers, and the gate scans, while the person looks at something else.
      staleTime: 0,
    }),
  trips: queryOptions({ queryKey: ['trips'], queryFn: api.trips.list, staleTime: 0 }),
  trip: (id: string) =>
    queryOptions({ queryKey: ['trips', id], queryFn: () => api.trips.get(id), staleTime: 0 }),
  tripBooking: (id: string) =>
    queryOptions({ queryKey: ['trip-booking', id], queryFn: () => api.tripBookings.get(id) }),
  paymentSummary: queryOptions({
    queryKey: ['payments', 'summary'],
    queryFn: api.payments.summary,
  }),
  payments: infiniteQueryOptions({
    queryKey: ['payments', 'list'],
    queryFn: ({ pageParam }) => api.payments.list(pageParam),
    ...pages,
  }),
  coach: {
    home: (team?: string) =>
      queryOptions({ queryKey: ['coach', 'home', team], queryFn: () => api.coach.home(team) }),
    plan: (team?: string, day?: string) =>
      queryOptions({
        queryKey: ['coach', 'plan', team, day],
        queryFn: () => api.coach.plan(team, day),
      }),
    attendance: (team?: string, session?: string) =>
      queryOptions({
        queryKey: ['coach', 'attendance', team, session],
        queryFn: () => api.coach.attendance(team, session),
        staleTime: 0,
      }),
    players: (team?: string) =>
      queryOptions({
        queryKey: ['coach', 'players', team],
        queryFn: () => api.coach.players(team),
      }),
    // The doctor may clear a player at any moment.
    player: (id: string) =>
      queryOptions({
        queryKey: ['coach', 'player', id],
        queryFn: () => api.coach.player(id),
        staleTime: 0,
      }),
    injury: (id: string) =>
      queryOptions({
        queryKey: ['coach', 'injury', id],
        queryFn: () => api.coach.injuryForm(id),
        staleTime: 0,
      }),
    results: (team?: string) =>
      queryOptions({
        queryKey: ['coach', 'results', team],
        queryFn: () => api.coach.results(team),
      }),
    match: (id: string) =>
      queryOptions({
        queryKey: ['coach', 'match', id],
        queryFn: () => api.coach.match(id),
        staleTime: 0,
      }),
  },
  // The doctor may answer or clear the player at any moment.
  recovery: (member?: string) =>
    queryOptions({
      queryKey: ['recovery', member ?? null],
      queryFn: () => api.recovery.get(member),
      staleTime: 0,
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
