import { ApiError } from '@sportex/shared';
import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';

export const sessionKey = ['session'] as const;

/** Calls `onSignedOut` when the server no longer accepts the login. */
export function createQueryClient(onSignedOut: () => void) {
  const onError = (error: unknown) => {
    if (error instanceof ApiError && error.code === 'UNAUTHENTICATED') onSignedOut();
  };
  return new QueryClient({
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
    defaultOptions: {
      queries: {
        staleTime: 15_000,
        // Try even when the browser says it is offline, so that the page can show the error.
        networkMode: 'always',
        // Only a lost connection or a server fault can go away by itself.
        retry: (count, error) =>
          count < 2 && error instanceof ApiError && ['OFFLINE', 'INTERNAL'].includes(error.code),
      },
      mutations: { networkMode: 'always' },
    },
  });
}
