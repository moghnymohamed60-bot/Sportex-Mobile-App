import { addDays, type Session } from '@sportex/shared';
import { Badge, Button, Icon, Panel, Text, colors, radius } from '@sportex/ui';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { CoachTeams, NoTeam, useCoachTeam } from '../../../../src/coach/team';
import { useClubTime } from '../../../../src/lib/club-time';
import { queries } from '../../../../src/lib/queries';
import { dots } from '../../../../src/lib/text';
import { sessionTitle } from '../../../../src/member/sessions';
import { QueryView, Screen } from '../../../../src/ui/Screen';

const tones = { COURT: 'info', GYM: 'warning', MATCH: 'success', REST: 'grey' } as const;

export default function Plan() {
  const { t } = useTranslation();
  const club = useClubTime();
  /** The first day of the week on show. The API starts with today. */
  const [start, setStart] = useState<string>();
  /** The day whose sessions are on show, or the whole week. */
  const [picked, setPicked] = useState<string>();
  const plan = useQuery({
    ...queries.coach.plan(useCoachTeam(), start),
    placeholderData: keepPreviousData,
  });
  const data = plan.data;
  const [first, last] = [data?.days[0]?.day, data?.days[6]?.day];
  const week =
    first && last
      ? `${first.slice(0, 7) === last.slice(0, 7) ? club.dayNumber(first) : club.dayMonth(first, 'long')} – ${club.dayMonth(last, 'long')}`
      : undefined;
  const move = (days: number) => {
    if (!first) return;
    setStart(addDays(first, days));
    setPicked(undefined);
  };
  return (
    <Screen
      kind="tab"
      title={t('coach.plan.title')}
      subtitle={data ? dots(data.team?.name, week) : undefined}
      onRefresh={plan.refetch}
      trailing={
        data?.team ? (
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Turn back label={t('coach.plan.previous')} onPress={() => move(-7)} />
            <Turn label={t('coach.plan.next')} onPress={() => move(7)} />
          </View>
        ) : undefined
      }
    >
      <QueryView query={plan}>
        {(loaded) => {
          if (!loaded.team) return <NoTeam />;
          const days = loaded.days.filter(({ day, sessions }) =>
            picked ? day === picked : sessions.length,
          );
          return (
            <>
              <CoachTeams teams={loaded.teams} team={loaded.team} />
              <View style={{ flexDirection: 'row', gap: 7 }}>
                {loaded.days.map(({ day, sessions }) => {
                  const on = picked ? day === picked : day === loaded.today;
                  return (
                    <Pressable
                      key={day}
                      accessibilityRole="button"
                      accessibilityLabel={[
                        club.dayLabel(day, 'long'),
                        ...sessions.map((session) => t(`session.${session.type}`)),
                      ].join(', ')}
                      accessibilityState={{ selected: on }}
                      onPress={() => setPicked(day === picked ? undefined : day)}
                      style={[styles.day, on && { backgroundColor: colors.blue }]}
                    >
                      <Text
                        variant="caption"
                        color={on ? 'white' : 'steel'}
                        style={{ fontSize: 11 }}
                      >
                        {club.weekday(day)}
                      </Text>
                      <Text
                        variant="cardTitle"
                        color={on ? 'white' : 'navy'}
                        style={{ fontFamily: 'Cairo_700Bold' }}
                      >
                        {club.dayNumber(day)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <Button
                size="bar"
                icon="plus"
                title={t('coach.plan.add')}
                onPress={() =>
                  router.push({
                    pathname: '/coach/add-session',
                    params: picked && picked >= loaded.today ? { day: picked } : {},
                  })
                }
              />
              {days.length ? null : (
                <Text color="steel" style={{ textAlign: 'center' }}>
                  {t('coach.plan.empty')}
                </Text>
              )}
              {days.map(({ day, sessions }) => (
                <View key={day} style={{ gap: 10 }}>
                  <Text
                    variant="label"
                    color="steel"
                    accessibilityRole="header"
                    style={{ fontFamily: 'Cairo_700Bold' }}
                  >
                    {club.dayLabel(day)}
                  </Text>
                  {sessions.length ? null : <Text color="steel">{t('coach.plan.empty')}</Text>}
                  {sessions.map((session) => (
                    <SessionCard
                      key={session.id}
                      session={session}
                      players={loaded.players}
                      open={day <= loaded.today && session.type !== 'REST'}
                    />
                  ))}
                </View>
              ))}
            </>
          );
        }}
      </QueryView>
    </Screen>
  );
}

function Turn(props: { label: string; back?: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={props.label}
      onPress={props.onPress}
      style={({ pressed }) => [styles.turn, pressed && { opacity: 0.6 }]}
    >
      <Icon name={props.back ? 'back' : 'chevron'} size={20} color={colors.navy} />
    </Pressable>
  );
}

/** A session of today or before opens its attendance. */
function SessionCard(props: { session: Session; players: number; open: boolean }) {
  const { session, players, open } = props;
  const { t } = useTranslation();
  const club = useClubTime();
  const title = sessionTitle(session, t);
  const rest = session.type === 'REST';
  const details = dots(session.location, session.summary);
  const card = (
    <Panel style={{ gap: 6, padding: 16 }}>
      <View style={styles.top}>
        <Badge label={t(`coach.type.${session.type}`)} tone={tones[session.type]} />
        <Text variant="caption" color="steel" style={{ flex: 1 }}>
          {rest ? t('schedule.allDay') : club.range(session)}
        </Text>
        <Text variant="caption" color="steel">
          {t('coach.players', { count: players })}
        </Text>
      </View>
      <Text variant="cardTitle" style={{ fontFamily: 'Cairo_700Bold' }}>
        {title}
      </Text>
      {details ? (
        <Text variant="caption" color="steel" style={{ fontSize: 13 }}>
          {details}
        </Text>
      ) : null}
    </Panel>
  );
  if (!open) return card;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('coach.plan.take', { title: dots(title, club.range(session)) })}
      onPress={() =>
        router.push({ pathname: '/coach/attendance', params: { session: session.id } })
      }
      style={({ pressed }) => pressed && { opacity: 0.7 }}
    >
      {card}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  day: {
    flex: 1,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    backgroundColor: colors.white,
  },
  turn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.white,
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
