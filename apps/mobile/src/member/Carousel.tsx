import type { Announcement } from '@sportex/shared';
import { Photo, Text, colors, gutter, radius, space } from '@sportex/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { imageOf } from '../lib/photo';

/** The news with pictures, one beside the other. It moves only when the person swipes. */
export function Carousel({
  stories,
  onOpen,
}: {
  stories: Announcement[];
  onOpen: (id: string) => void;
}) {
  const { t } = useTranslation();
  const width = useWindowDimensions().width - gutter * 2;
  const [index, setIndex] = useState(0);
  return (
    <View style={{ gap: space.md }}>
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={32}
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
            style={{ width }}
          >
            <Photo {...(imageOf(story) ?? { url: null })}>
              {story.tag ? (
                <View style={styles.tag}>
                  <Text variant="chip">{story.tag}</Text>
                </View>
              ) : null}
              <Text variant="cardTitle" color="white" numberOfLines={2}>
                {story.title}
              </Text>
            </Photo>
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
  frame: { flexGrow: 0, borderRadius: radius.lg, overflow: 'hidden' },
  tag: {
    alignSelf: 'flex-start',
    paddingHorizontal: space.sm,
    borderRadius: radius.sm,
    backgroundColor: colors.lime,
  },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: space.xs },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.silver },
  dotOn: { backgroundColor: colors.navy },
});
