import type { Announcement } from '@sportex/shared';
import { Button, MessageState, PhotoCard, Text, space } from '@sportex/ui';
import { useInfiniteQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useClubTime } from '../../../src/lib/club-time';
import { imageOf } from '../../../src/lib/photo';
import { queries } from '../../../src/lib/queries';
import { dots } from '../../../src/lib/text';
import { QueryView, Screen } from '../../../src/ui/Screen';

/** Figma has no frame for the list, so it reuses the announcement card. */
export default function News() {
  const { t } = useTranslation();
  const news = useInfiniteQuery(queries.news);
  return (
    <Screen title={t('news.title')} onRefresh={news.refetch}>
      <QueryView query={news} shape="photos">
        {({ pages }) => {
          const items = pages.flatMap((page) => page.items);
          if (!items.length) return <MessageState icon="news" title={t('news.empty')} />;
          return (
            <View style={{ gap: space.lg }}>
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
    <PhotoCard
      photo={imageOf(item)}
      label={`${item.title}, ${when}`}
      onPress={() => router.push({ pathname: '/news/[id]', params: { id: item.id } })}
    >
      <Text variant="caption" color="steel">
        {dots(item.tag, when)}
      </Text>
      <Text variant="cardTitle">{item.title}</Text>
      <Text color="steel" numberOfLines={2}>
        {item.body}
      </Text>
    </PhotoCard>
  );
}
