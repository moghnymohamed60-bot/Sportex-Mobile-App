import * as SecureStore from 'expo-secure-store';
import { noPrefs, parsePrefs, type DevicePrefs } from './device-prefs.shared';

const KEY = 'sportex.device';

/** Choices for this phone and this login. They are cleared when the person logs out. */
export const devicePrefs = {
  async load(): Promise<DevicePrefs> {
    return parsePrefs(await SecureStore.getItemAsync(KEY).catch(() => null));
  },
  async save(change: Partial<DevicePrefs>) {
    await SecureStore.setItemAsync(KEY, JSON.stringify({ ...(await this.load()), ...change }));
  },
  clear: () => SecureStore.deleteItemAsync(KEY),
};
export { noPrefs };
