import type { Announcement } from '@sportex/shared';
import { Text, colors, gutter, radius } from '@sportex/ui';
import { useIsFocused } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AccessibilityInfo,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

const ADVANCE_MS = 4000;

/** The news with pictures. It moves by itself until the person touches it. */
export function Carousel({
  stories,
  onOpen,
}: {
  stories: Announcement[];
  onOpen: (id: string) => void;
}) {
  const { t } = useTranslation();
  const width = useWindowDimensions().width - gutter * 2;
  const focused = useIsFocused();
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const [index, setIndex] = useState(0);
  const [still, setStill] = useState(false);

  useEffect(() => {
    void Promise.all([
      AccessibilityInfo.isReduceMotionEnabled(),
      AccessibilityInfo.isScreenReaderEnabled(),
    ]).then(([reduce, reader]) => {
      // Browsers always report a screen reader, because they cannot tell.
      if (reduce || (reader && typeof document === 'undefined')) setStill(true);
    });
  }, []);

  const moving = focused && !still && stories.length > 1;
  useEffect(() => {
    if (!moving) return;
    const timer = setTimeout(
      () => scroller.current?.scrollTo({ x: ((index + 1) % stories.length) * width }),
      ADVANCE_MS,
    );
    return () => clearTimeout(timer);
  }, [moving, index, stories.length, width]);

  return (
    <View style={{ gap: 10 }}>
      <ScrollView
        ref={scroller}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={32}
        onScrollBeginDrag={() => setStill(true)}
        onTouchStart={() => setStill(true)}
        onScroll={({ nativeEvent }) => {
          const next = Math.round(nativeEvent.contentOffset.x / width);
          if (next !== index && next >= 0 && next < stories.length) setIndex(next);
        }}
        style={[styles.frame, { width }]}
      >
        {stories.map((story, position) => (
          <Pressable
            key={story.id}
            accessibilityRole="button"
            accessibilityLabel={t('home.story', {
              title: story.title,
              position: position + 1,
              count: stories.length,
            })}
            onPress={() => onOpen(story.id)}
            style={{ width, height: 180, backgroundColor: colors.navy }}
          >
            {story.imageUrl ? (
              <Image
                source={{ uri: story.imageUrl }}
                accessible={false}
                resizeMode="cover"
                style={StyleSheet.absoluteFill}
              />
            ) : null}
            <Svg style={StyleSheet.absoluteFill} width={width} height={180}>
              <Defs>
                <LinearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor={colors.navy} stopOpacity={0} />
                  <Stop offset="0.35" stopColor={colors.navy} stopOpacity={0.15} />
                  <Stop offset="1" stopColor={colors.navy} stopOpacity={0.85} />
                </LinearGradient>
              </Defs>
              <Rect width={width} height={180} fill="url(#shade)" />
            </Svg>
            <View style={styles.text}>
              {story.tag ? (
                <View style={styles.tag}>
                  <Text variant="chip">{story.tag}</Text>
                </View>
              ) : null}
              <Text color="white" numberOfLines={2} style={styles.title}>
                {story.title}
              </Text>
            </View>
          </Pressable>
        ))}
      </ScrollView>
      <View style={styles.dots} importantForAccessibility="no-hide-descendants" aria-hidden>
        {stories.map((story, position) => (
          <View key={story.id} style={[styles.dot, position === index && styles.dotOn]} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { height: 180, flexGrow: 0, borderRadius: radius.xl, overflow: 'hidden' },
  text: { position: 'absolute', start: 18, end: 18, bottom: 16, gap: 6 },
  tag: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    borderRadius: radius.sm,
    backgroundColor: colors.lime,
  },
  title: { fontFamily: 'Cairo_700Bold', fontSize: 19, lineHeight: 24, maxWidth: 270 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: 'rgba(16, 24, 45, 0.18)' },
  dotOn: { width: 20, backgroundColor: colors.navy },
});
