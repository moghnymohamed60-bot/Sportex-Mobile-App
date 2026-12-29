/** The browser goes to the payment page and comes back to the checkout. */
export const checkoutPage = {
  returnTo: 'web',
  open: async (url: string) => window.location.assign(url),
} as const;
