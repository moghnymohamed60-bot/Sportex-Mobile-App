import type { z } from 'zod';
import {
  loginResponseSchema,
  loginResultSchema,
  sessionUserSchema,
  tokensSchema,
  type LoginCodeInput,
  type LoginInput,
  type ResetPasswordInput,
  type Tokens,
} from './auth.js';
import {
  bookingSchema,
  courtListSchema,
  courtTimesSchema,
  paymentPageSchema,
  paymentSummarySchema,
  type CreateBookingInput,
  type PayBookingInput,
  type PushTokenInput,
} from './booking.js';
import { apiErrorSchema, type ErrorCode } from './errors.js';
import {
  familyRecordSchema,
  familySchema,
  foundFamilySchema,
  type AddFamilyInput,
  type FindFamilyInput,
} from './family.js';
import {
  announcementPageSchema,
  announcementSchema,
  clubContactSchema,
  dashboardSchema,
  homeSchema,
  myDataSchema,
  notificationPageSchema,
  profileSchema,
  scheduleSchema,
  servicesSchema,
  settingsSchema,
  standingsSchema,
  uploadTargetSchema,
  type ChangePasswordInput,
  type PhotoType,
  type UpdateSettingsInput,
} from './member.js';
import {
  documentUploadSchema,
  membershipOverviewSchema,
  membershipSwitchSchema,
  renewalOptionsSchema,
  renewalSchema,
  switchReviewDetailSchema,
  switchReviewPageSchema,
  switchReviewSchema,
  type CreateRenewalInput,
  type PayRenewalInput,
  type UploadDocumentInput,
} from './membership.js';
import {
  attendanceSavedSchema,
  coachAttendanceSchema,
  coachHomeSchema,
  coachMatchSchema,
  coachPlanSchema,
  coachPlayerSchema,
  coachPlayersSchema,
  coachResultsSchema,
  injuryFormSchema,
  injurySentSchema,
  resultSavedSchema,
  sessionAddedSchema,
  type CreateSessionInput,
  type RecordResultInput,
  type ReportInjuryInput,
  type SaveAnalyticsInput,
  type SaveAttendanceInput,
} from './coach.js';
import {
  passengerSchema,
  tripBookingSchema,
  tripDetailsSchema,
  tripListSchema,
  type CreateTripBookingInput,
  type FindPassengerInput,
} from './trips.js';
import {
  gateVisitSchema,
  visitorListSchema,
  visitorReviewPageSchema,
  visitorReviewSchema,
  visitorSchema,
  type CreateVisitorInput,
  type VisitorReviewQuery,
} from './visitors.js';
import {
  adminCourtSchema,
  adminCourtsSchema,
  adminOverviewSchema,
  adminPlanSchema,
  adminPlansSchema,
  adminTripSchema,
  adminTripsSchema,
  deskRenewalsSchema,
  gateEntriesSchema,
  postedNewsSchema,
  type DenyVisitorInput,
  type PostNewsInput,
  type SaveCourtInput,
  type SavePlanInput,
  type SaveTripInput,
} from './admin.js';
import {
  casePageSchema,
  doctorDeskSchema,
  injuryReportSchema,
  medicalCaseSchema,
  recoverySchema,
  type CaseQuery,
  type ClearanceStatus,
  type PlanDraft,
  type SaveDiagnosisInput,
} from './medical.js';
import {
  clubListSchema,
  signupMemberSchema,
  signupStartedSchema,
  type CompleteSignupInput,
  type MembershipInput,
  type StartSignupInput,
} from './signup.js';
import {
  joinOptionsSchema,
  registrationReviewPageSchema,
  registrationSchema,
  sportListSchema,
  sportTeamsSchema,
  type CreateRegistrationInput,
  type ReviewInput,
  type ReviewQuery,
} from './sports.js';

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

  async function raw(
    method: string,
    path: string,
    body?: unknown,
    accessToken?: string,
    idempotencyKey?: string,
  ) {
    const headers: Record<string, string> = {};
    if (body !== undefined) headers['content-type'] = 'application/json';
    if (accessToken) headers.authorization = `Bearer ${accessToken}`;
    if (idempotencyKey) headers['idempotency-key'] = idempotencyKey;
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

  async function authorised(method: string, path: string, body?: unknown, key?: string) {
    const used = tokens.get()?.accessToken;
    let response = await raw(method, path, body, used, key);
    if (response.status === 401 && used) {
      const current = tokens.get();
      // Another request may have refreshed while this one was in flight.
      const next = current && current.accessToken !== used ? current : await refresh();
      if (next) response = await raw(method, path, body, next.accessToken, key);
    }
    return response;
  }

  async function request<T>(
    method: string,
    path: string,
    schema: z.ZodType<T>,
    body?: unknown,
    /** Lets a repeated call answer like the first one instead of doing it twice. */
    idempotencyKey?: string,
  ): Promise<T> {
    return read(await authorised(method, path, body, idempotencyKey), schema);
  }

  /** For calls that answer with no body. */
  async function command(method: string, path: string, body?: unknown): Promise<void> {
    const response = await authorised(method, path, body);
    if (!response.ok) read(response, sessionUserSchema);
  }

  const query = (params: Record<string, string | undefined>) => {
    const entries = Object.entries(params).filter((entry): entry is [string, string] => !!entry[1]);
    return entries.length ? `?${new URLSearchParams(entries).toString()}` : '';
  };

  async function send204(path: string, body: unknown) {
    const response = await raw('POST', path, body);
    if (!response.ok) read(response, sessionUserSchema);
  }

  return {
    request,
    auth: {
      login: async (input: LoginInput) =>
        read(await raw('POST', '/auth/login', input), loginResultSchema),
      loginCode: async (input: LoginCodeInput) =>
        read(await raw('POST', '/auth/login/code', input), loginResponseSchema),
      changePassword: (input: ChangePasswordInput) =>
        request('POST', '/auth/change-password', tokensSchema, input),
      logout: (refreshToken: string) => send204('/auth/logout', { refreshToken }),
      forgotPassword: (email: string) => send204('/auth/forgot-password', { email }),
      resetPassword: (input: ResetPasswordInput) => send204('/auth/reset-password', input),
      me: () => request('GET', '/auth/me', sessionUserSchema),
    },
    member: {
      home: () => request('GET', '/home', homeSchema),
      services: () => request('GET', '/services', servicesSchema),
      schedule: (day?: string) => request('GET', `/schedule${query({ day })}`, scheduleSchema),
      dashboard: (team?: string) => request('GET', `/dashboard${query({ team })}`, dashboardSchema),
      standings: (team?: string) => request('GET', `/standings${query({ team })}`, standingsSchema),
      profile: () => request('GET', '/members/me', profileSchema),
      photoUpload: (contentType: PhotoType) =>
        request('POST', '/members/me/photo-upload', uploadTargetSchema, { contentType }),
      setPhoto: (key: string) => command('PUT', '/members/me/photo', { key }),
      removePhoto: () => command('DELETE', '/members/me/photo'),
      export: (password: string) =>
        request('POST', '/members/me/export', myDataSchema, { password }),
      deleteAccount: (password: string) => command('POST', '/members/me/delete', { password }),
    },
    courts: {
      list: () => request('GET', '/courts', courtListSchema),
      times: (id: string) =>
        request('GET', `/courts/${encodeURIComponent(id)}/times`, courtTimesSchema),
    },
    bookings: {
      create: (input: CreateBookingInput, key: string) =>
        request('POST', '/bookings', bookingSchema, input, key),
      get: (id: string) => request('GET', `/bookings/${encodeURIComponent(id)}`, bookingSchema),
      pay: (id: string, input: PayBookingInput, key: string) =>
        request('POST', `/bookings/${encodeURIComponent(id)}/pay`, bookingSchema, input, key),
      cancel: (id: string) =>
        request('POST', `/bookings/${encodeURIComponent(id)}/cancel`, bookingSchema),
      join: (id: string) => command('PUT', `/bookings/${encodeURIComponent(id)}/players/me`),
      leave: (id: string) => command('DELETE', `/bookings/${encodeURIComponent(id)}/players/me`),
    },
    sports: {
      list: () => request('GET', '/sports', sportListSchema),
      teams: (id: string) =>
        request('GET', `/sports/${encodeURIComponent(id)}/teams`, sportTeamsSchema),
      joinOptions: (teamId: string) =>
        request('GET', `/teams/${encodeURIComponent(teamId)}/join`, joinOptionsSchema),
    },
    registrations: {
      create: (input: CreateRegistrationInput) =>
        request('POST', '/registrations', registrationSchema, input),
      get: (id: string) =>
        request('GET', `/registrations/${encodeURIComponent(id)}`, registrationSchema),
    },
    membership: {
      overview: () => request('GET', '/membership', membershipOverviewSchema),
      switch: () => request('GET', '/membership/switch', membershipSwitchSchema),
      submitSwitch: () => request('POST', '/membership/switch', membershipSwitchSchema),
      startUpload: (input: UploadDocumentInput) =>
        request('POST', '/membership/switch/documents', documentUploadSchema, input),
      /** Checks and scans the file that was just sent to the storage. */
      finishUpload: (id: string) =>
        request(
          'POST',
          `/membership/switch/documents/${encodeURIComponent(id)}/uploaded`,
          membershipSwitchSchema,
        ),
    },
    renewals: {
      options: () => request('GET', '/renewals/options', renewalOptionsSchema),
      create: (input: CreateRenewalInput, key: string) =>
        request('POST', '/renewals', renewalSchema, input, key),
      get: (id: string) => request('GET', `/renewals/${encodeURIComponent(id)}`, renewalSchema),
      pay: (id: string, input: PayRenewalInput, key: string) =>
        request('POST', `/renewals/${encodeURIComponent(id)}/pay`, renewalSchema, input, key),
    },
    family: {
      list: () => request('GET', '/family', familySchema),
      find: (input: FindFamilyInput) => request('POST', '/family/find', foundFamilySchema, input),
      add: (input: AddFamilyInput) => request('POST', '/family', familySchema, input),
      remove: (id: string) => command('DELETE', `/family/${encodeURIComponent(id)}`),
      record: (id: string) =>
        request('GET', `/family/${encodeURIComponent(id)}`, familyRecordSchema),
    },
    visitors: {
      list: () => request('GET', '/visitors', visitorListSchema),
      create: (input: CreateVisitorInput) => request('POST', '/visitors', visitorSchema, input),
      get: (id: string) => request('GET', `/visitors/${encodeURIComponent(id)}`, visitorSchema),
      cancel: (id: string) =>
        request('POST', `/visitors/${encodeURIComponent(id)}/cancel`, visitorSchema),
    },
    trips: {
      list: () => request('GET', '/trips', tripListSchema),
      get: (id: string) => request('GET', `/trips/${encodeURIComponent(id)}`, tripDetailsSchema),
      findPassenger: (id: string, input: FindPassengerInput) =>
        request('POST', `/trips/${encodeURIComponent(id)}/passengers`, passengerSchema, input),
      book: (id: string, input: CreateTripBookingInput, key: string) =>
        request('POST', `/trips/${encodeURIComponent(id)}/bookings`, tripBookingSchema, input, key),
    },
    tripBookings: {
      get: (id: string) =>
        request('GET', `/trip-bookings/${encodeURIComponent(id)}`, tripBookingSchema),
      pay: (id: string, input: PayBookingInput, key: string) =>
        request(
          'POST',
          `/trip-bookings/${encodeURIComponent(id)}/pay`,
          tripBookingSchema,
          input,
          key,
        ),
      cancel: (id: string) =>
        request('POST', `/trip-bookings/${encodeURIComponent(id)}/cancel`, tripBookingSchema),
    },
    payments: {
      summary: () => request('GET', '/payments/summary', paymentSummarySchema),
      list: (cursor?: string) => request('GET', `/payments${query({ cursor })}`, paymentPageSchema),
    },
    coach: {
      home: (team?: string) => request('GET', `/coach/home${query({ team })}`, coachHomeSchema),
      plan: (team?: string, day?: string) =>
        request('GET', `/coach/plan${query({ team, day })}`, coachPlanSchema),
      addSession: (input: CreateSessionInput) =>
        request('POST', '/coach/sessions', sessionAddedSchema, input),
      attendance: (team?: string, session?: string) =>
        request('GET', `/coach/attendance${query({ team, session })}`, coachAttendanceSchema),
      saveAttendance: (session: string, input: SaveAttendanceInput) =>
        request(
          'PUT',
          `/coach/sessions/${encodeURIComponent(session)}/attendance`,
          attendanceSavedSchema,
          input,
        ),
      players: (team?: string) =>
        request('GET', `/coach/players${query({ team })}`, coachPlayersSchema),
      player: (id: string) =>
        request('GET', `/coach/players/${encodeURIComponent(id)}`, coachPlayerSchema),
      saveAnalytics: (id: string, input: SaveAnalyticsInput) =>
        request(
          'PUT',
          `/coach/players/${encodeURIComponent(id)}/analytics`,
          coachPlayerSchema,
          input,
        ),
      injuryForm: (id: string) =>
        request('GET', `/coach/players/${encodeURIComponent(id)}/injury`, injuryFormSchema),
      reportInjury: (id: string, input: ReportInjuryInput) =>
        request('POST', `/coach/players/${encodeURIComponent(id)}/injury`, injurySentSchema, input),
      results: (team?: string) =>
        request('GET', `/coach/results${query({ team })}`, coachResultsSchema),
      match: (id: string) =>
        request('GET', `/coach/matches/${encodeURIComponent(id)}`, coachMatchSchema),
      recordResult: (id: string, input: RecordResultInput) =>
        request('PUT', `/coach/matches/${encodeURIComponent(id)}/result`, resultSavedSchema, input),
    },
    recovery: {
      get: (member?: string) => request('GET', `/recovery${query({ member })}`, recoverySchema),
      acknowledge: (plan: string) =>
        command('POST', `/recovery/plans/${encodeURIComponent(plan)}/acknowledge`),
      task: (plan: string, index: number, done: number) =>
        command('PUT', `/recovery/plans/${encodeURIComponent(plan)}/tasks/${index}`, { done }),
      ask: (plan: string, question: string) =>
        command('POST', `/recovery/plans/${encodeURIComponent(plan)}/questions`, { question }),
    },
    doctor: {
      desk: () => request('GET', '/doctor/desk', doctorDeskSchema),
      cases: (state: CaseQuery['state'], cursor?: string) =>
        request('GET', `/doctor/cases${query({ state, cursor })}`, casePageSchema),
      report: (id: string) =>
        request('GET', `/doctor/reports/${encodeURIComponent(id)}`, injuryReportSchema),
      start: (report: string) =>
        request('POST', `/doctor/reports/${encodeURIComponent(report)}/case`, medicalCaseSchema),
      case: (id: string) =>
        request('GET', `/doctor/cases/${encodeURIComponent(id)}`, medicalCaseSchema),
      diagnose: (id: string, input: SaveDiagnosisInput) =>
        request(
          'PUT',
          `/doctor/cases/${encodeURIComponent(id)}/diagnosis`,
          medicalCaseSchema,
          input,
        ),
      saveDraft: (id: string, input: PlanDraft) =>
        request('PUT', `/doctor/cases/${encodeURIComponent(id)}/plan`, medicalCaseSchema, input),
      sendPlan: (id: string, input: PlanDraft) =>
        request(
          'POST',
          `/doctor/cases/${encodeURIComponent(id)}/plan/send`,
          medicalCaseSchema,
          input,
        ),
      setClearance: (id: string, status: ClearanceStatus) =>
        request('POST', `/doctor/cases/${encodeURIComponent(id)}/clearance`, medicalCaseSchema, {
          status,
        }),
      answer: (question: string, answer: string) =>
        command('POST', `/doctor/questions/${encodeURIComponent(question)}/answer`, { answer }),
    },
    admin: {
      overview: () => request('GET', '/admin/overview', adminOverviewSchema),
      registrations: (status: ReviewQuery['status'], cursor?: string) =>
        request(
          'GET',
          `/admin/registrations${query({ status, cursor })}`,
          registrationReviewPageSchema,
        ),
      reviewRegistration: (id: string, input: ReviewInput) =>
        request(
          'POST',
          `/admin/registrations/${encodeURIComponent(id)}/review`,
          registrationSchema,
          input,
        ),
      visitors: (status: VisitorReviewQuery['status'], cursor?: string) =>
        request('GET', `/admin/visitors${query({ status, cursor })}`, visitorReviewPageSchema),
      reviewVisitor: (id: string, input: ReviewInput) =>
        request(
          'POST',
          `/admin/visitors/${encodeURIComponent(id)}/review`,
          visitorReviewSchema,
          input,
        ),
      switches: (status: ReviewQuery['status'], cursor?: string) =>
        request(
          'GET',
          `/admin/switch-requests${query({ status, cursor })}`,
          switchReviewPageSchema,
        ),
      switchRequest: (id: string) =>
        request(
          'GET',
          `/admin/switch-requests/${encodeURIComponent(id)}`,
          switchReviewDetailSchema,
        ),
      reviewSwitch: (id: string, input: ReviewInput) =>
        request(
          'POST',
          `/admin/switch-requests/${encodeURIComponent(id)}/review`,
          switchReviewSchema,
          input,
        ),
      renewals: () => request('GET', '/admin/renewals', deskRenewalsSchema),
      renewalReceived: (id: string) =>
        command('POST', `/admin/renewals/${encodeURIComponent(id)}/received`),
      courts: () => request('GET', '/admin/courts', adminCourtsSchema),
      saveCourt: (id: string | null, input: SaveCourtInput) =>
        id
          ? request('PUT', `/admin/courts/${encodeURIComponent(id)}`, adminCourtSchema, input)
          : request('POST', '/admin/courts', adminCourtSchema, input),
      plans: () => request('GET', '/admin/plans', adminPlansSchema),
      savePlan: (id: string | null, input: SavePlanInput) =>
        id
          ? request('PUT', `/admin/plans/${encodeURIComponent(id)}`, adminPlanSchema, input)
          : request('POST', '/admin/plans', adminPlanSchema, input),
      trips: () => request('GET', '/admin/trips', adminTripsSchema),
      saveTrip: (id: string | null, input: SaveTripInput) =>
        id
          ? request('PUT', `/admin/trips/${encodeURIComponent(id)}`, adminTripSchema, input)
          : request('POST', '/admin/trips', adminTripSchema, input),
      cancelTrip: (id: string) =>
        request('POST', `/admin/trips/${encodeURIComponent(id)}/cancel`, adminTripSchema),
      postNews: (input: PostNewsInput) =>
        request('POST', '/admin/announcements', postedNewsSchema, input),
      removeNews: (id: string) =>
        command('DELETE', `/admin/announcements/${encodeURIComponent(id)}`),
    },
    gate: {
      check: (code: string) => request('POST', '/gate/passes/check', gateVisitSchema, { code }),
      enter: (code: string) => request('POST', '/gate/passes/enter', gateVisitSchema, { code }),
      deny: (input: DenyVisitorInput) => command('POST', '/gate/passes/deny', input),
      entries: () => request('GET', '/gate/entries', gateEntriesSchema),
    },
    pushTokens: {
      add: (input: PushTokenInput) => command('PUT', '/push-tokens', input),
      remove: (token: string) => command('DELETE', `/push-tokens/${encodeURIComponent(token)}`),
    },
    news: {
      list: (cursor?: string) =>
        request('GET', `/announcements${query({ cursor })}`, announcementPageSchema),
      get: (id: string) =>
        request('GET', `/announcements/${encodeURIComponent(id)}`, announcementSchema),
    },
    notifications: {
      list: (cursor?: string) =>
        request('GET', `/notifications${query({ cursor })}`, notificationPageSchema),
      read: (id: string) => command('POST', `/notifications/${encodeURIComponent(id)}/read`),
      readAll: () => command('POST', '/notifications/read-all'),
    },
    settings: {
      get: () => request('GET', '/settings', settingsSchema),
      update: (input: UpdateSettingsInput) => request('PATCH', '/settings', settingsSchema, input),
    },
    club: () => request('GET', '/club', clubContactSchema),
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
