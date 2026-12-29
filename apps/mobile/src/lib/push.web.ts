import type { PushTokenInput } from '@sportex/shared';

export const push = {
  register: async (_save: (input: PushTokenInput) => Promise<void>) => {},
  unregister: async (_remove: (token: string) => Promise<void>) => {},
  onOpen: (_open: (link: string) => void) => () => {},
};
