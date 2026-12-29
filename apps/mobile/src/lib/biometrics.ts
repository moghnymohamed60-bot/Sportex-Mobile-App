import * as LocalAuthentication from 'expo-local-authentication';

export const biometrics = {
  /** True when the phone has Face ID or a fingerprint reader and the person has set it up. */
  available: async () =>
    (await LocalAuthentication.hasHardwareAsync()) && (await LocalAuthentication.isEnrolledAsync()),
  confirm: async (promptMessage: string) =>
    (await LocalAuthentication.authenticateAsync({ promptMessage })).success,
};
