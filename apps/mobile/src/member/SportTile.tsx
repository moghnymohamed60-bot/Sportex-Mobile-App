import type { Sport } from '@sportex/shared';
import { Icon, Text, colors, fonts, icons, radius, type IconName } from '@sportex/ui';
import { Pressable, StyleSheet, View } from 'react-native';

/** Icons carry the name of the sport. A sport that a club adds itself gets a ball. */
export const sportIcon = (slug: string): IconName => (slug in icons ? (slug as IconName) : 'ball');

export function SportTile(props: { sport: Sport; text: string; onPress: () => void }) {
  const { sport, text, onPress } = props;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${sport.name}, ${text}`}
      onPress={onPress}
      style={({ pressed }) => [styles.tile, pressed && { opacity: 0.6 }]}
    >
      <View style={styles.icon}>
        <Icon name={sportIcon(sport.slug)} size={22} color={colors.ink} />
      </View>
      <View style={{ gap: 4 }}>
        <Text variant="row" style={{ fontFamily: fonts.bold, fontSize: 16 }}>
          {sport.name}
        </Text>
        <Text variant="caption" color="steel">
          {text}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    flexBasis: '45%',
    flexGrow: 1,
    minHeight: 142,
    padding: 16,
    justifyContent: 'space-between',
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.white,
  },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.tint,
  },
});
