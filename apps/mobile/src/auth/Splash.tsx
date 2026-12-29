import { Logo, LogoSymbol, Text, colors, touchTarget } from '@sportex/ui';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const native = Platform.OS !== 'web';

/** Figma frames 01 to 04: the closing point, then the loop, then the whole logo on navy. */
export function Splash({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation();
  const { top } = useSafeAreaInsets();
  const loop = useRef(new Animated.Value(0)).current;
  const reveal = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let cancelled = false;
    const to = (value: Animated.Value, duration: number, delay = 0) =>
      Animated.timing(value, {
        toValue: 1,
        duration,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: native,
      });
    const animation = Animated.sequence([
      to(loop, 500, 250),
      to(reveal, 400, 250),
      Animated.delay(700),
    ]);
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (cancelled) return;
      if (reduce) {
        loop.setValue(1);
        reveal.setValue(1);
        return onDone();
      }
      animation.start(({ finished }) => finished && onDone());
    });
    return () => {
      cancelled = true;
      animation.stop();
    };
  }, [loop, reveal, onDone]);

  const fadeOut = reveal.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });
  const scale = loop.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] });
  return (
    <View style={styles.screen}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.navy, { opacity: reveal }]} />
      <Animated.View style={[styles.layer, { opacity: fadeOut, transform: [{ scale }] }]}>
        <LogoSymbol on="dark" height={87.4} dotOnly />
        <Animated.View style={[styles.layer, { opacity: loop }]}>
          <LogoSymbol on="dark" height={87.4} />
        </Animated.View>
      </Animated.View>
      <Animated.View style={[styles.layer, { opacity: reveal }]}>
        <Logo on="dark" height={69.6} tagline={t('app.tagline')} />
      </Animated.View>
      <Pressable
        accessibilityRole="button"
        onPress={onDone}
        style={[styles.skip, { top: Math.max(top, 16) }]}
      >
        <Text color="white" style={styles.skipText}>
          {t('splash.skip')}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.night },
  navy: { backgroundColor: colors.navy },
  layer: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  skip: {
    position: 'absolute',
    end: 20,
    minWidth: touchTarget,
    height: touchTarget,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipText: { fontFamily: 'Cairo_600SemiBold' },
});
