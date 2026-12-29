/** The browser goes to the payment page and comes back to the checkout. */
export const checkoutPage = {
  returnTo: 'web',
  open: async (url: string) => {
    // A screen change that was just asked for has to reach the browser's history first.
    await new Promise((resolve) => setTimeout(resolve, 150));
    window.location.assign(url);
  },
} as const;
