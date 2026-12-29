import { ApiError } from '@sportex/shared';
import { focusManager, QueryClient } from '@tanstack/react-query';
import { AppState, Platform } from 'react-native';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Try even when the phone says it is offline, so that the screen can show the error.
      networkMode: 'always',
      // Only a lost connection or a server fault can go away by itself.
      retry: (count, error) =>
        count < 2 && error instanceof ApiError && ['OFFLINE', 'INTERNAL'].includes(error.code),
    },
    mutations: { networkMode: 'always' },
  },
});

// Coming back to the app refreshes what is on screen. Browsers do this by themselves.
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => focusManager.setFocused(state === 'active'));
}
