import type { AppNotification } from '@sportex/shared';
import {
  Button,
  IconTile,
  ListPanel,
  MessageState,
  Text,
  colors,
  space,
  type IconName,
  type Tone,
} from '@sportex/ui';
import { useInfiniteQuery } from '@tanstack/react-query';
import { router, type Href } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { useClubTime } from '../../src/lib/club-time';
import { errorMessage } from '../../src/lib/error-message';
import { queries, useMarkRead } from '../../src/lib/queries';
import { QueryView, Screen } from '../../src/ui/Screen';
import { Section, TextLink } from '../../src/ui/Section';

const looks: Record<AppNotification['type'], { name: IconName; tone: Tone }> = {
  RECOVERY_PLAN: { name: 'pulse', tone: 'red' },
  TRAINING: { name: 'calendar', tone: 'neutral' },
  MATCH: { name: 'ball', tone: 'neutral' },
  ANNOUNCEMENT: { name: 'news', tone: 'amber' },
  PAYMENT: { name: 'card', tone: 'green' },
  BOOKING: { name: 'court', tone: 'neutral' },
  FAMILY: { name: 'users', tone: 'neutral' },
  REGISTRATION: { name: 'basketball', tone: 'neutral' },
  VISITOR: { name: 'qr', tone: 'amber' },
  MEMBERSHIP: { name: 'card', tone: 'neutral' },
  TRIP: { name: 'bus', tone: 'neutral' },
  MEDICAL: { name: 'pulse', tone: 'red' },
  COACH_COMMENT: { name: 'chat', tone: 'neutral' },
};

export default function Notifications() {
  const { t } = useTranslation();
  const list = useInfiniteQuery(queries.notifications);
  const markRead = useMarkRead();
  const unread = list.data?.pages[0]?.unread;
  return (
    <Screen
      title={t('notifications.title')}
      subtitle={unread === undefined ? undefined : t('notifications.unread', { count: unread })}
      trailing={
        unread ? (
          <TextLink label={t('notifications.markAll')} onPress={() => markRead.mutate(undefined)} />
        ) : null
      }
      onRefresh={list.refetch}
    >
      {markRead.isError ? (
        <Text variant="caption" color="red" accessibilityRole="alert">
          {errorMessage(markRead.error, t)}
        </Text>
      ) : null}
      <QueryView query={list}>
        {({ pages }) => {
          const now = pages[0]?.now ?? '';
          const items = pages.flatMap((page) => page.items);
          if (!items.length) {
            return (
              <MessageState
                icon="bell"
                title={t('notifications.empty')}
                message={t('notifications.emptyText')}
              />
            );
          }
          const group = (read: boolean) => {
            const rows = items.filter((item) => item.read === read);
            return rows.length ? (
              <Section size="label" title={t(read ? 'notifications.earlier' : 'notifications.new')}>
                <ListPanel>
                  {rows.map((item) => (
                    <Row
                      key={item.id}
                      item={item}
                      now={now}
                      onPress={() => {
                        if (!item.read) markRead.mutate(item.id);
                        // Links come from the server and always point inside the app.
                        if (item.deepLink?.startsWith('/')) router.push(item.deepLink as Href);
                      }}
                    />
                  ))}
                </ListPanel>
              </Section>
            ) : null;
          };
          return (
            <>
              {group(false)}
              {group(true)}
              {list.hasNextPage ? (
                <Button
                  title={t('common.more')}
                  variant="link"
                  loading={list.isFetchingNextPage}
                  onPress={() => void list.fetchNextPage()}
                />
              ) : null}
            </>
          );
        }}
      </QueryView>
    </Screen>
  );
}

function Row({ item, now, onPress }: { item: AppNotification; now: string; onPress: () => void }) {
  const { t } = useTranslation();
  const when = useClubTime().ago(item.createdAt, now);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[item.read ? '' : t('notifications.new'), item.title, item.body, when]
        .filter(Boolean)
        .join(', ')}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}
    >
      <IconTile {...looks[item.type]} />
      <View style={{ flex: 1 }}>
        <View style={styles.head}>
          <Text variant={item.read ? 'label' : 'row'} style={{ flex: 1 }}>
            {item.title}
          </Text>
          <Text variant="caption" color="steel">
            {when}
          </Text>
          {item.read ? null : <View style={styles.dot} />}
        </View>
        <Text variant="caption" color="steel">
          {item.body}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.md, paddingVertical: space.md },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.blue },
});
