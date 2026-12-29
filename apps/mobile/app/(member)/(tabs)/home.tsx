import type { Announcement, Home as HomeData } from '@sportex/shared';
import {
  Avatar,
  Icon,
  IconTile,
  ListPanel,
  LogoSymbol,
  Panel,
  Text,
  VerifiedBadge,
  colors,
  gutter,
  radius,
  shadows,
  touchTarget,
  type IconName,
  type Tone,
} from '@sportex/ui';
import { useQuery } from '@tanstack/react-query';
import { router, type Href } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSession } from '../../../src/auth/session';
import { useClubTime } from '../../../src/lib/club-time';
import { queries } from '../../../src/lib/queries';
import { dots, firstName, initials } from '../../../src/lib/text';
import { Carousel } from '../../../src/member/Carousel';
import { TodayCard, sessionTitle } from '../../../src/member/sessions';
import { QueryView, Scroller } from '../../../src/ui/Screen';
import { Section } from '../../../src/ui/Section';

const quickActions: { key: string; icon: IconName; tone: Tone; href: Href }[] = [
  { key: 'book', icon: 'calendar', tone: 'blue', href: '/book' },
  { key: 'join', icon: 'basketball', tone: 'lime', href: '/register' },
  { key: 'visitor', icon: 'qr', tone: 'amber', href: '/visitors' },
  { key: 'membership', icon: 'card', tone: 'grey', href: '/membership' },
];

const openNews = (id: string) => router.push({ pathname: '/news/[id]', params: { id } });

export default function Home() {
  const insets = useSafeAreaInsets();
  const home = useQuery(queries.home);
  return (
    <Scroller onRefresh={home.refetch} top={0} bottom={32}>
      <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
        <TopBar data={home.data} />
        {home.data?.stories.length ? (
          <Carousel stories={home.data.stories} onOpen={openNews} />
        ) : null}
        <QuickActions />
      </View>
      <QueryView query={home}>{(data) => <Body data={data} />}</QueryView>
    </Scroller>
  );
}

function TopBar({ data }: { data?: HomeData }) {
  const { t } = useTranslation();
  const name = useSession((state) => state.user?.fullName ?? '');
  const unread = data?.unread ?? 0;
  return (
    <View style={styles.bar}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('tabs.member.profile')}
        onPress={() => router.navigate('/profile')}
      >
        <Avatar initials={initials(name)} size={48} tone="solid" photoUrl={data?.photoUrl} />
      </Pressable>
      <View style={{ flex: 1 }}>
        <Text variant="heading" accessibilityRole="header" numberOfLines={1}>
          {t('home.greeting', { name: firstName(name) })}
        </Text>
        {data ? (
          <View style={styles.idChip}>
            <Text variant="chip" color="limeDark" numberOfLines={1}>
              {dots(t('home.memberId', { id: data.memberNo }), data.teams[0]?.name)}
            </Text>
          </View>
        ) : null}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          unread ? t('notifications.openUnread', { count: unread }) : t('notifications.title')
        }
        onPress={() => router.push('/notifications')}
        style={styles.bell}
      >
        <Icon name="bell" size={22} color={colors.white} />
        {unread ? <View style={styles.unread} /> : null}
      </Pressable>
    </View>
  );
}

function QuickActions() {
  const { t } = useTranslation();
  return (
    <View style={styles.quick}>
      {quickActions.map(({ key, icon, tone, href }) => (
        <Pressable
          key={key}
          accessibilityRole="button"
          accessibilityLabel={t(`home.quick.${key}`)}
          onPress={() => router.push(href)}
          style={({ pressed }) => [styles.action, pressed && { opacity: 0.6 }]}
        >
          <IconTile name={icon} tone={tone} size={64} />
          <Text variant="caption" numberOfLines={1} style={{ fontFamily: 'Cairo_600SemiBold' }}>
            {t(`home.quick.${key}`)}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

function Body({ data }: { data: HomeData }) {
  const { t } = useTranslation();
  const club = useClubTime();
  const list = data.tomorrow
    .filter((session) => session.type !== 'REST')
    .map((session) => `${t(`home.next.${session.type}`)} ${club.time(session.startsAt)}`)
    .join(t('home.then'));
  const tomorrow = list ? t('home.tomorrow', { list }) : undefined;
  return (
    <>
      <Section
        title={t('home.announcements')}
        action={{
          label: t('common.viewAll'),
          hint: t('home.allNews'),
          chevron: true,
          onPress: () => router.push('/news'),
        }}
      >
        {data.latest ? (
          <NewsCard item={data.latest} now={data.now} />
        ) : (
          <Panel>
            <Text color="steel">{t('news.empty')}</Text>
          </Panel>
        )}
      </Section>
      {data.teams.length ? (
        <Section
          title={club.weekday(data.today, 'long')}
          subtitle={club.dayMonth(data.today)}
          action={{
            label: t('schedule.title'),
            chevron: true,
            onPress: () => router.push('/schedule'),
          }}
        >
          {data.sessions.map((session, index) => (
            <TodayCard
              key={session.id}
              session={session}
              tomorrow={index === data.sessions.length - 1 ? tomorrow : undefined}
              onPress={() => router.push({ pathname: '/schedule', params: { day: data.today } })}
            />
          ))}
          {data.sessions.length ? null : (
            <Panel>
              <Text>{t('home.noTraining')}</Text>
              {tomorrow ? <Text color="steel">{tomorrow}</Text> : null}
            </Panel>
          )}
        </Section>
      ) : null}
      {data.events.length ? (
        <Section title={t('home.events')}>
          <ListPanel>
            {data.events.map((event) => (
              <EventRow key={event.id} event={event} />
            ))}
          </ListPanel>
        </Section>
      ) : null}
    </>
  );
}

function NewsCard({ item, now }: { item: Announcement; now: string }) {
  const { t } = useTranslation();
  const club = useClubTime();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t('home.readMore')}: ${item.title}`}
      onPress={() => openNews(item.id)}
      style={({ pressed }) => pressed && { opacity: 0.7 }}
    >
      <Panel style={{ gap: 14 }}>
        <View style={styles.author}>
          <View style={styles.clubLogo}>
            <LogoSymbol on="dark" height={20} />
          </View>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text variant="row" style={{ fontFamily: 'Cairo_700Bold' }}>
                {t('news.author')}
              </Text>
              <VerifiedBadge />
            </View>
            <Text variant="caption" color="steel">
              {club.ago(item.publishedAt, now)}
            </Text>
          </View>
        </View>
        <Text style={{ fontSize: 15, lineHeight: 23 }} numberOfLines={4}>
          {item.body}
        </Text>
        <View style={styles.more}>
          <Text variant="caption" color="steel" style={{ flex: 1 }}>
            {item.title}
          </Text>
          <Text variant="row" color="ink" style={{ fontSize: 14 }}>
            {t('home.readMore')}
          </Text>
          <Icon name="chevron" size={16} color={colors.ink} />
        </View>
      </Panel>
    </Pressable>
  );
}

function EventRow({ event }: { event: Announcement }) {
  const club = useClubTime();
  if (!event.eventAt) return null;
  const day = club.dayOf(event.eventAt);
  const details = dots(event.eventPlace, `${club.weekday(day)}, ${club.time(event.eventAt)}`);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${event.title}, ${club.dayLabel(day)}, ${details}`}
      onPress={() => openNews(event.id)}
      style={({ pressed }) => [styles.event, pressed && { opacity: 0.6 }]}
    >
      <View style={styles.date}>
        <Text
          variant="cardTitle"
          color="ink"
          style={{ fontFamily: 'Cairo_700Bold', lineHeight: 24 }}
        >
          {club.dayNumber(day)}
        </Text>
        <Text variant="caption" color="ink" style={{ fontSize: 11, lineHeight: 16 }}>
          {club.month(day)}
        </Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="row">{event.title}</Text>
        <Text variant="caption" color="steel">
          {details}
        </Text>
      </View>
      <Icon name="chevron" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  top: {
    marginHorizontal: -gutter,
    paddingHorizontal: gutter,
    paddingBottom: 24,
    gap: 16,
    borderBottomStartRadius: 28,
    borderBottomEndRadius: 28,
    backgroundColor: colors.white,
    boxShadow: shadows.panel,
  },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  idChip: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 1,
    borderRadius: radius.sm,
    backgroundColor: colors.limeTint,
  },
  bell: {
    width: touchTarget,
    height: touchTarget,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.navy,
  },
  unread: {
    position: 'absolute',
    top: 9,
    end: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.navy,
    backgroundColor: colors.lime,
  },
  quick: { flexDirection: 'row', justifyContent: 'space-between' },
  action: { width: 80, alignItems: 'center', gap: 8 },
  author: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  clubLogo: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.navy,
  },
  more: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
  },
  event: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12 },
  date: {
    width: 48,
    height: 52,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.tint,
  },
});
