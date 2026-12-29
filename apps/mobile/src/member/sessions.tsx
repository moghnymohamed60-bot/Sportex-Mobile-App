import type { Session } from '@sportex/shared';
import { Icon, Panel, Text, colors, radius } from '@sportex/ui';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { useClubTime } from '../lib/club-time';
import { dots } from '../lib/text';

/** The dot and stripe colour of each kind of session. */
export const sessionColors = {
  COURT: colors.blue,
  GYM: colors.navy,
  MATCH: colors.lime,
  REST: colors.silver,
} as const;

export const sessionTitle = (session: Session, t: TFunction) =>
  session.match ? t('session.versus', { opponent: session.match.opponent }) : session.title;

/** The time of a session on a tile. */
export function TimeTile({ at, solid = false }: { at: string; solid?: boolean }) {
  const { time, period } = useClubTime().timeParts(at);
  const color = solid ? 'white' : 'ink';
  return (
    <View style={[styles.time, solid && { backgroundColor: colors.blue }]}>
      <Text variant="row" color={color} style={{ fontFamily: 'Cairo_700Bold' }}>
        {time}
      </Text>
      <Text variant="caption" color={color} style={{ fontSize: 11 }}>
        {period}
      </Text>
    </View>
  );
}

/** Today's session on Home. */
export function TodayCard({
  session,
  tomorrow,
  onPress,
}: {
  session: Session;
  tomorrow?: string;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const club = useClubTime();
  const title = sessionTitle(session, t);
  const when = dots(club.range(session), session.location);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${when}`}
      onPress={onPress}
      style={({ pressed }) => pressed && { opacity: 0.7 }}
    >
      <Panel style={{ gap: 16 }}>
        <View style={styles.row}>
          <TimeTile at={session.startsAt} solid />
          <View style={{ flex: 1, gap: 2 }}>
            <View style={styles.chip}>
              <Text variant="chip" color="ink" style={{ fontSize: 11 }}>
                {t(`session.${session.type}`)}
              </Text>
            </View>
            <Text style={styles.title}>{title}</Text>
            <Text color="steel" style={{ fontSize: 13 }}>
              {when}
            </Text>
          </View>
        </View>
        {session.drills.length ? (
          <View style={styles.drills}>
            {session.drills.map((drill, index) => (
              <View key={index} style={styles.drill}>
                <Text variant="caption" style={{ fontFamily: 'Cairo_600SemiBold' }}>
                  {drill.name}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
        {tomorrow ? (
          <View style={styles.tomorrow}>
            <Icon name="clock" color={colors.steel} />
            <Text variant="caption" color="steel" style={{ flex: 1 }}>
              {tomorrow}
            </Text>
          </View>
        ) : null}
      </Panel>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  time: {
    width: 60,
    height: 60,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.tint,
  },
  row: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  chip: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 1,
    borderRadius: 8,
    backgroundColor: colors.tint,
  },
  title: { fontFamily: 'Cairo_700Bold', fontSize: 18, lineHeight: 28 },
  drills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  drill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radius.sm,
    backgroundColor: colors.bg,
  },
  tomorrow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
  },
});
