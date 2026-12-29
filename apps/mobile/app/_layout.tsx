import { Cairo_400Regular } from '@expo-google-fonts/cairo/400Regular';
import { Cairo_500Medium } from '@expo-google-fonts/cairo/500Medium';
import { Cairo_600SemiBold } from '@expo-google-fonts/cairo/600SemiBold';
import { SpaceGrotesk_500Medium } from '@expo-google-fonts/space-grotesk/500Medium';
import { SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk/700Bold';
import { ToastHost } from '@sportex/ui';
import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { I18nextProvider } from 'react-i18next';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Gate } from '../src/auth/Gate';
import { areaOf, useSession } from '../src/auth/session';
import { i18n } from '../src/i18n';
import { queryClient } from '../src/lib/query-client';
import { stackOptions } from '../src/ui/stack';

void SplashScreen.preventAutoHideAsync();

/** The screen of this navigator where each area starts. */
const homes = { member: '(member)', coach: '(coach)', console: 'web-console' } as const;

export default function RootLayout() {
  const [loaded, error] = useFonts({
    Cairo_400Regular,
    Cairo_500Medium,
    Cairo_600SemiBold,
    SpaceGrotesk_500Medium,
    SpaceGrotesk_700Bold,
  });
  const restore = useSession((state) => state.restore);
  const status = useSession((state) => state.status);
  const area = useSession((state) => areaOf(state.user));
  const home = status === 'in' && area ? homes[area] : undefined;
  const landing = status === 'out' ? 'login' : home;
  const ready = loaded || error !== null;

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  useEffect(() => {
    void restore();
  }, [restore]);

  if (!ready) return null;

  return (
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={queryClient}>
        <SafeAreaProvider>
          <StatusBar style="dark" />
          <Gate>
            <Stack screenOptions={stackOptions}>
              {/* A redirect from inside a screen is ignored while the guards change, so they do it. */}
              <Stack.Screen name="index" options={{ animation: 'none' }} />
              <Stack.Protected guard={status === 'out'} redirectTo={landing}>
                <Stack.Screen name="login" options={{ animation: 'fade' }} />
                <Stack.Screen name="login-code" />
                <Stack.Screen name="forgot-password" />
                <Stack.Screen name="reset-requested" />
                <Stack.Screen name="signup" />
                <Stack.Screen name="signup-done" />
              </Stack.Protected>
              <Stack.Protected guard={area === 'member'} redirectTo={landing}>
                <Stack.Screen name="(member)" />
              </Stack.Protected>
              <Stack.Protected guard={area === 'coach'} redirectTo={landing}>
                <Stack.Screen name="(coach)" />
              </Stack.Protected>
              <Stack.Protected guard={area === 'console'} redirectTo={landing}>
                <Stack.Screen name="web-console" />
              </Stack.Protected>
            </Stack>
          </Gate>
          <ToastHost />
        </SafeAreaProvider>
      </QueryClientProvider>
    </I18nextProvider>
  );
}
