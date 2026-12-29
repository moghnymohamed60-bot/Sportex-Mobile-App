import { ApiError } from '@sportex/shared';
import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Only a lost connection or a server fault can go away by itself.
      retry: (count, error) =>
        count < 2 && error instanceof ApiError && ['OFFLINE', 'INTERNAL'].includes(error.code),
    },
  },
});
