import { addDays, type Schedule, type Session } from '@sportex/shared';
import { Icon, Panel, Text, colors, radius, touchTarget } from '@sportex/ui';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { useClubTime } from '../lib/club-time';
import { dots } from '../lib/text';
import { sessionTitle } from './sessions';

export function DayView({ data, day }: { data: Schedule; day: string }) {
  const { t } = useTranslation();
  const sessions = data.days.find((entry) => entry.day === day)?.sessions ?? [];
  return (
    <>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <DayButton day={addDays(day, -1)} direction="previous" />
        <DayButton day={addDays(day, 1)} direction="next" />
      </View>
      {sessions.map((session) =>
        session.type === 'GYM' ? (
          <GymCard key={session.id} session={session} />
        ) : (
          <PlanCard key={session.id} session={session} />
        ),
      )}
      {sessions.some((session) => session.type === 'GYM') ? null : (
        <View style={styles.none}>
          <Icon name="none" />
          <Text style={{ fontSize: 13 }} color="steel">
            {t(sessions.length ? 'schedule.noGym' : 'schedule.nothing')}
          </Text>
        </View>
      )}
    </>
  );
}

function DayButton({ day, direction }: { day: string; direction: 'previous' | 'next' }) {
  const { t } = useTranslation();
  const club = useClubTime();
  const label = `${club.weekday(day)} ${club.dayNumber(day)}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t(`schedule.${direction}`, { day: club.dayLabel(day, 'long') })}
      onPress={() => router.setParams({ day })}
      style={({ pressed }) => [styles.dayButton, pressed && { opacity: 0.6 }]}
    >
      <Text variant="row" color="ink" style={{ fontSize: 14 }}>
        {direction === 'next' ? `${label}  ›` : `‹  ${label}`}
      </Text>
    </Pressable>
  );
}

/** Court sessions, matches and rest days, with the plan as a timeline. */
function PlanCard({ session }: { session: Session }) {
  const { t } = useTranslation();
  const club = useClubTime();
  return (
    <View style={styles.plan}>
      <View style={styles.chip}>
        <Text variant="chip" color="limeDark">
          {t(`session.${session.type}`)}
        </Text>
      </View>
      <Text variant="heading" color="white" accessibilityRole="header">
        {sessionTitle(session, t)}
      </Text>
      {session.type === 'REST' ? null : (
        <View style={styles.when}>
          <Icon name="clock" color={colors.white} />
          <Text color="mist" style={{ fontSize: 13, flex: 1 }}>
            {dots(club.range(session), session.location)}
          </Text>
        </View>
      )}
      {session.drills.length ? (
        <>
          <Text variant="label" color="mist" style={{ marginTop: 8 }}>
            {t('schedule.plan')}
          </Text>
          <View>
            {session.drills.map((drill, index) => (
              <View key={index} style={styles.step}>
                <Text
                  variant="label"
                  color="lime"
                  style={{ width: 48, fontFamily: 'Cairo_700Bold' }}
                >
                  {drill.time ? club.wallClock(drill.time) : t('schedule.after')}
                </Text>
                <View style={styles.rail}>
                  <View style={styles.point} />
                  {index < session.drills.length - 1 ? <View style={styles.line} /> : null}
                </View>
                <Text variant="row" color="white" style={styles.stepText}>
                  {drill.name}
                </Text>
              </View>
            ))}
          </View>
        </>
      ) : session.summary ? (
        <Text color="mist">{session.summary}</Text>
      ) : null}
    </View>
  );
}

function GymCard({ session }: { session: Session }) {
  const { t } = useTranslation();
  const club = useClubTime();
  return (
    <Panel style={{ gap: 6, borderRadius: radius.pill }}>
      <View style={[styles.chip, { backgroundColor: colors.greyTint }]}>
        <Text variant="chip">{t('session.GYM')}</Text>
      </View>
      <Text variant="sheetTitle" accessibilityRole="header">
        {session.title}
      </Text>
      <View style={styles.when}>
        <Icon name="clock" />
        <Text color="steel" style={{ fontSize: 13, flex: 1 }}>
          {dots(club.range(session), session.location)}
        </Text>
      </View>
      <View style={{ marginTop: 6 }}>
        {session.drills.map((drill, index) => (
          <View key={index} style={[styles.exercise, index > 0 && styles.divider]}>
            <View style={styles.number}>
              <Text variant="chip" color="ink">
                {index + 1}
              </Text>
            </View>
            <Text variant="row" style={{ flex: 1 }}>
              {drill.name}
            </Text>
            {drill.sets ? (
              <Text color="steel" style={{ fontSize: 13 }}>
                {drill.sets}
              </Text>
            ) : null}
          </View>
        ))}
      </View>
    </Panel>
  );
}

const styles = StyleSheet.create({
  dayButton: {
    flex: 1,
    minHeight: touchTarget,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.hairline,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
  },
  plan: { gap: 6, padding: 20, borderRadius: radius.pill, backgroundColor: colors.navy },
  chip: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    borderRadius: radius.sm,
    backgroundColor: colors.limeTint,
  },
  when: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  step: { flexDirection: 'row', minHeight: 52 },
  rail: { width: 34, alignItems: 'center', paddingTop: 7 },
  point: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.lime },
  line: { flex: 1, width: 2, backgroundColor: 'rgba(255, 255, 255, 0.18)' },
  stepText: { flex: 1, fontFamily: 'Cairo_500Medium', paddingBottom: 12 },
  none: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4 },
  exercise: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11 },
  divider: { borderTopWidth: 1, borderTopColor: colors.hairline },
  number: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.tint,
  },
});
