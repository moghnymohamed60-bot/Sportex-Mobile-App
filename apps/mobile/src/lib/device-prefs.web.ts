import { noPrefs } from './device-prefs.shared';

/** The browser build has no Face ID and no phone calendar, so there is nothing to keep. */
export const devicePrefs = {
  load: async () => noPrefs,
  save: async () => {},
  clear: async () => {},
};
export { noPrefs };
