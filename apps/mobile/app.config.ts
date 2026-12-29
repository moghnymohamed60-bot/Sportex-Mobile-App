import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Everything is in app.json. Only a build that talks to a server on your own computer needs more:
 * phones refuse plain HTTP, and the real app has to keep refusing it.
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  const app = config as ExpoConfig;
  if (!process.env.SPORTEX_LOCAL_BUILD) return app;
  return {
    ...app,
    plugins: [
      ...(app.plugins ?? []),
      ['expo-build-properties', { android: { usesCleartextTraffic: true } }],
    ],
  };
};
