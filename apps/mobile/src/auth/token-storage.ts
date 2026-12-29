import * as SecureStore from 'expo-secure-store';
import { tokensSchema, type Tokens } from '@sportex/shared';

const KEY = 'sportex.tokens';

/** iOS Keychain and Android Keystore. */
export const tokenStorage = {
  async load(): Promise<Tokens | null> {
    try {
      const saved = tokensSchema.safeParse(JSON.parse((await SecureStore.getItemAsync(KEY)) ?? ''));
      return saved.success ? saved.data : null;
    } catch {
      // Nothing saved, or the key was lost when the phone was restored from a backup.
      return null;
    }
  },
  save: (tokens: Tokens) => SecureStore.setItemAsync(KEY, JSON.stringify(tokens)),
  clear: () => SecureStore.deleteItemAsync(KEY),
};
