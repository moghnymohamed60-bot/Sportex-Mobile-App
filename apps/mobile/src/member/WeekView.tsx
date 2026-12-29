import type { Schedule, Session } from '@sportex/shared';
import { Panel, Text, colors, radius } from '@sportex/ui';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { useClubTime } from '../lib/club-time';
import { dots } from '../lib/text';
import { sessionColors, sessionTitle } from './sessions';

const openDay = (day: string) => router.push({ pathname: '/schedule', params: { day } });
const types = ['COURT', 'GYM', 'MATCH', 'REST'] as const;

export function WeekView({ data }: { data: Schedule }) {
  const { t } = useTranslation();
  const club = useClubTime();
  const sessions = data.days.flatMap((day) => day.sessions);
  const several = data.teams.length > 1;
  return (
    <>
      <View style={styles.strip}>
        {data.days.map(({ day, sessions: ofDay }) => {
          const on = day === data.today;
          const kinds = [...new Set(ofDay.map((session) => session.type))];
          return (
            <Pressable
              key={day}
              accessibilityRole="button"
              accessibilityLabel={[
                club.dayLabel(day, 'long'),
                ...ofDay.map((session) => t(`session.${session.type}`)),
              ].join(', ')}
              accessibilityState={{ selected: on }}
              onPress={() => openDay(day)}
              style={[styles.day, on && { backgroundColor: colors.blue }]}
            >
              <Text variant="caption" color={on ? 'white' : 'steel'} style={{ fontSize: 11 }}>
                {club.weekday(day)}
              </Text>
              <Text
                variant="cardTitle"
                color={on ? 'white' : 'navy'}
                style={{ fontFamily: 'Cairo_700Bold' }}
              >
                {club.dayNumber(day)}
              </Text>
              <View style={styles.dots}>
                {kinds.map((kind) => (
                  <View
                    key={kind}
                    style={[
                      styles.dot,
                      kind === 'MATCH' && { width: 12 },
                      { backgroundColor: on ? colors.white : sessionColors[kind] },
                    ]}
                  />
                ))}
              </View>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.totals}>
        {types.map((type) => (
          <View key={type} style={styles.total}>
            <View style={[styles.dot, { backgroundColor: sessionColors[type] }]} />
            <Text variant="caption" style={{ fontSize: 13 }}>
              {t(`schedule.total.${type}`, {
                count: sessions.filter((session) => session.type === type).length,
              })}
            </Text>
          </View>
        ))}
      </View>
      {data.days
        .filter((day) => day.sessions.length)
        .map(({ day, sessions: ofDay }) => (
          <View key={day} style={styles.group}>
            <View style={styles.date}>
              <Text variant="caption" color={day === data.today ? 'ink' : 'steel'}>
                {club.weekday(day)}
              </Text>
              <Text
                variant="sheetTitle"
                color={day === data.today ? 'ink' : 'navy'}
                style={{ fontSize: 19 }}
              >
                {club.dayNumber(day)}
              </Text>
            </View>
            <View style={{ flex: 1, gap: 10 }}>
              {ofDay.map((session) => (
                <SessionCard
                  key={session.id}
                  session={session}
                  team={several ? session.teamName : undefined}
                  onPress={() => openDay(day)}
                />
              ))}
            </View>
          </View>
        ))}
    </>
  );
}

function SessionCard({
  session,
  team,
  onPress,
}: {
  session: Session;
  team?: string;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const club = useClubTime();
  const title = sessionTitle(session, t);
  const when =
    session.type === 'REST' ? t('schedule.allDay') : dots(club.range(session), session.location);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[title, when, team, session.summary].filter(Boolean).join(', ')}
      onPress={onPress}
      style={({ pressed }) => pressed && { opacity: 0.7 }}
    >
      <Panel style={styles.card}>
        <View style={[styles.stripe, { backgroundColor: sessionColors[session.type] }]} />
        <View style={{ flex: 1, paddingVertical: 14, paddingHorizontal: 12, gap: 2 }}>
          <Text variant="row" style={{ fontFamily: 'Cairo_700Bold' }}>
            {title}
          </Text>
          <Text variant="caption" color="steel">
            {dots(when, team)}
          </Text>
          {session.summary ? (
            <Text variant="caption" color="steel">
              {session.summary}
            </Text>
          ) : null}
        </View>
      </Panel>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  strip: { flexDirection: 'row', gap: 7 },
  day: {
    flex: 1,
    height: 90,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.hairline,
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.white,
  },
  dots: { flexDirection: 'row', gap: 4, height: 6 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  totals: { flexDirection: 'row', gap: 8 },
  total: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 38,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.white,
  },
  group: { flexDirection: 'row', gap: 14 },
  date: { width: 40, alignItems: 'center' },
  card: { flexDirection: 'row', padding: 0, borderRadius: radius.lg, overflow: 'hidden' },
  stripe: { width: 5 },
});
