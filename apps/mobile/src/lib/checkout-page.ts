import { openAuthSessionAsync } from 'expo-web-browser';

/** Opens the payment provider's page over the app. The server learns the result, not the app. */
export const checkoutPage = {
  returnTo: 'app',
  open: async (url: string) => {
    await openAuthSessionAsync(url, 'sportex://book/checkout');
  },
} as const;
