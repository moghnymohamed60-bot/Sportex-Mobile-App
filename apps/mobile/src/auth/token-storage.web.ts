import { tokensSchema, type Tokens } from '@sportex/shared';

const KEY = 'sportex.tokens';

/** The web build is for development and tests. Tokens last until the tab closes. */
export const tokenStorage = {
  async load(): Promise<Tokens | null> {
    try {
      const saved = tokensSchema.safeParse(JSON.parse(sessionStorage.getItem(KEY) ?? ''));
      return saved.success ? saved.data : null;
    } catch {
      return null;
    }
  },
  async save(tokens: Tokens) {
    sessionStorage.setItem(KEY, JSON.stringify(tokens));
  },
  async clear() {
    sessionStorage.removeItem(KEY);
  },
};
