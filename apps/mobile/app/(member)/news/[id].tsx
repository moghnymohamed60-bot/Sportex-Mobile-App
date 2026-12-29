import type { Announcement } from '@sportex/shared';
import { Button, Card, Icon, Photo, Text, colors, radius, space } from '@sportex/ui';
import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useClubTime } from '../../../src/lib/club-time';
import { imageOf } from '../../../src/lib/photo';
import { queries } from '../../../src/lib/queries';
import { dots } from '../../../src/lib/text';
import { QueryView, Screen } from '../../../src/ui/Screen';

export default function NewsItem() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const item = useQuery(queries.announcement(id));
  return (
    <Screen title={t('news.one')} onRefresh={item.refetch}>
      <QueryView query={item} shape="detail">
        {(data) => <Story item={data} />}
      </QueryView>
    </Screen>
  );
}

function Story({ item }: { item: Announcement }) {
  const { t } = useTranslation();
  const club = useClubTime();
  const { title, body, eventAt, eventPlace, publishedAt } = item;
  const image = imageOf(item);
  return (
    <>
      {image ? <Photo ratio="header" {...image} style={{ borderRadius: radius.lg }} /> : null}
      <Card style={{ gap: space.md }}>
        <Text variant="caption" color="steel">
          {dots(t('news.eyebrow'), club.dayMonth(club.dayOf(publishedAt)))}
        </Text>
        <Text variant="title" accessibilityRole="header">
          {title}
        </Text>
        {eventAt ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <Icon name="calendar" color={colors.navy} />
            <Text variant="label" style={{ flex: 1 }}>
              {dots(`${club.dayLabel(club.dayOf(eventAt))}, ${club.time(eventAt)}`, eventPlace)}
            </Text>
          </View>
        ) : null}
        <Text variant="input">{body}</Text>
        <Button
          title={t('news.back')}
          variant="secondary"
          onPress={() => router.dismissTo('/news')}
        />
      </Card>
    </>
  );
}
