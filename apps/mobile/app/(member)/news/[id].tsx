import { Button, Icon, Panel, Text, colors, radius } from '@sportex/ui';
import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Image, View } from 'react-native';
import { useClubTime } from '../../../src/lib/club-time';
import { queries } from '../../../src/lib/queries';
import { dots } from '../../../src/lib/text';
import { QueryView, Screen } from '../../../src/ui/Screen';

export default function NewsItem() {
  const { t } = useTranslation();
  const club = useClubTime();
  const { id } = useLocalSearchParams<{ id: string }>();
  const item = useQuery(queries.announcement(id));
  return (
    <Screen title={t('news.one')} onRefresh={item.refetch}>
      <QueryView query={item}>
        {({ title, body, imageUrl, eventAt, eventPlace, publishedAt }) => (
          <Panel style={{ gap: 12 }}>
            {imageUrl ? (
              <Image
                source={{ uri: imageUrl }}
                accessible={false}
                style={{ height: 156, borderRadius: radius.md, backgroundColor: colors.navy }}
              />
            ) : null}
            <Text variant="caption" color="ink">
              {dots(t('news.eyebrow'), club.dayMonth(club.dayOf(publishedAt)))}
            </Text>
            <Text variant="title" accessibilityRole="header">
              {title}
            </Text>
            {eventAt ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Icon name="calendar" color={colors.ink} />
                <Text style={{ flex: 1, fontFamily: 'Cairo_600SemiBold' }}>
                  {dots(`${club.dayLabel(club.dayOf(eventAt))}, ${club.time(eventAt)}`, eventPlace)}
                </Text>
              </View>
            ) : null}
            <Text style={{ fontSize: 16, lineHeight: 28 }}>{body}</Text>
            <Button
              title={t('news.back')}
              variant="secondary"
              onPress={() => router.dismissTo('/news')}
            />
          </Panel>
        )}
      </QueryView>
    </Screen>
  );
}
