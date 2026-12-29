import { colors, motion } from '@sportex/ui';
import { Platform } from 'react-native';

/** Every stack moves the same way: a short slide on iOS, a short fade and rise on Android. */
export const stackOptions = {
  headerShown: false,
  contentStyle: { backgroundColor: colors.bg },
  animation: Platform.OS === 'ios' ? 'simple_push' : 'fade_from_bottom',
  animationDuration: motion.duration,
} as const;
