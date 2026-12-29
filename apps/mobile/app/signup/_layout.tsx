import { colors } from '@sportex/ui';
import { Stack } from 'expo-router';
import { useEffect } from 'react';
import { clearSignup } from '../../src/auth/signup';

export default function SignupLayout() {
  // Leaving sign-up forgets the answers, the password included.
  useEffect(() => clearSignup, []);
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />
  );
}
