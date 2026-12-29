import type { Announcement } from '@sportex/shared';
import { Button, MessageState, Panel, Text, colors } from '@sportex/ui';
import { useInfiniteQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Image, Pressable, View } from 'react-native';
import { useClubTime } from '../../../src/lib/club-time';
import { queries } from '../../../src/lib/queries';
import { dots } from '../../../src/lib/text';
import { QueryView, Screen } from '../../../src/ui/Screen';

/** Figma has no frame for the list, so it reuses the announcement card. */
export default function News() {
  const { t } = useTranslation();
  const news = useInfiniteQuery(queries.news);
  return (
    <Screen title={t('news.title')} onRefresh={news.refetch}>
      <QueryView query={news}>
        {({ pages }) => {
          const items = pages.flatMap((page) => page.items);
          if (!items.length) return <MessageState icon="news" title={t('news.empty')} />;
          return (
            <View style={{ gap: 14 }}>
              {items.map((item) => (
                <Item key={item.id} item={item} now={pages[0]?.now ?? ''} />
              ))}
              {news.hasNextPage ? (
                <Button
                  title={t('common.more')}
                  variant="link"
                  loading={news.isFetchingNextPage}
                  onPress={() => void news.fetchNextPage()}
                />
              ) : null}
            </View>
          );
        }}
      </QueryView>
    </Screen>
  );
}

function Item({ item, now }: { item: Announcement; now: string }) {
  const when = useClubTime().ago(item.publishedAt, now);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.title}, ${when}`}
      onPress={() => router.push({ pathname: '/news/[id]', params: { id: item.id } })}
      style={({ pressed }) => pressed && { opacity: 0.7 }}
    >
      <Panel style={{ padding: 0, overflow: 'hidden' }}>
        {item.imageUrl ? (
          <Image
            source={{ uri: item.imageUrl }}
            accessible={false}
            style={{ height: 130, backgroundColor: colors.navy }}
          />
        ) : null}
        <View style={{ padding: 16, gap: 4 }}>
          <Text variant="caption" color="steel">
            {dots(item.tag, when)}
          </Text>
          <Text variant="cardTitle">{item.title}</Text>
          <Text color="steel" numberOfLines={2}>
            {item.body}
          </Text>
        </View>
      </Panel>
    </Pressable>
  );
}
