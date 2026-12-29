import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from './Icon';
import { Text } from './Text';
import { colors, motion, radius, space } from './tokens';

const VISIBLE_MS = 2500;

let show: ((message: string) => void) | undefined;

/** A short message such as "Saved". It goes away by itself. */
export const toast = (message: string) => show?.(message);

/** Shows the toasts. One of them, around the whole app. */
export function ToastHost() {
  const { top } = useSafeAreaInsets();
  const [message, setMessage] = useState<{ text: string }>();
  const [shown] = useState(() => new Animated.Value(0));

  useEffect(() => {
    show = (text) => setMessage({ text });
    return () => {
      show = undefined;
    };
  }, []);

  useEffect(() => {
    if (!message) return;
    const move = (toValue: number) =>
      Animated.timing(shown, {
        toValue,
        duration: motion.duration,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      });
    move(1).start();
    const timer = setTimeout(() => {
      move(0).start(({ finished }) => finished && setMessage(undefined));
    }, VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [message, shown]);

  if (!message) return null;
  return (
    <Animated.View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      pointerEvents="none"
      style={[
        styles.toast,
        {
          top: top + space.sm,
          opacity: shown,
          transform: [
            { translateY: shown.interpolate({ inputRange: [0, 1], outputRange: [-12, 0] }) },
          ],
        },
      ]}
    >
      <Icon name="check" color={colors.white} />
      <Text variant="label" color="white" style={{ flexShrink: 1 }}>
        {message.text}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    alignSelf: 'center',
    maxWidth: '90%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: 44,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    borderRadius: radius.md,
    backgroundColor: colors.navy,
  },
});
