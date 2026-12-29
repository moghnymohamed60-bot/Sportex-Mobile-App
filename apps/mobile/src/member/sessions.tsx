import type { Session } from '@sportex/shared';
import { Icon, Card, Text, colors, radius, space, pressedStyle } from '@sportex/ui';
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
      <Text variant="row" color={color}>
        {time}
      </Text>
      <Text variant="caption" color={color}>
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
      style={({ pressed }) => pressed && pressedStyle}
    >
      <Card style={{ gap: space.lg }}>
        <View style={styles.row}>
          <TimeTile at={session.startsAt} solid />
          <View style={{ flex: 1 }}>
            <View style={styles.chip}>
              <Text variant="chip" color="ink">
                {t(`session.${session.type}`)}
              </Text>
            </View>
            <Text variant="cardTitle">{title}</Text>
            <Text color="steel">{when}</Text>
          </View>
        </View>
        {session.drills.length ? (
          <View style={styles.drills}>
            {session.drills.map((drill, index) => (
              <View key={index} style={styles.drill}>
                <Text variant="caption">{drill.name}</Text>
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
      </Card>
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
  row: { flexDirection: 'row', gap: space.md, alignItems: 'center' },
  chip: {
    alignSelf: 'flex-start',
    paddingHorizontal: space.sm,
    borderRadius: radius.sm,
    backgroundColor: colors.tint,
  },
  drills: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  drill: {
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    borderRadius: radius.sm,
    backgroundColor: colors.bg,
  },
  tomorrow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingTop: space.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
