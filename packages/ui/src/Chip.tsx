import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Text';
import { colors, fonts, radius, touchTarget } from './tokens';

const tones = {
  success: { bg: colors.limeTint, text: 'limeDark' },
  positive: { bg: colors.greenTint, text: 'green' },
  warning: { bg: colors.amberTint, text: 'amber' },
  danger: { bg: colors.redTint, text: 'red' },
  info: { bg: colors.tint, text: 'ink' },
  plain: { bg: colors.white, text: 'navy' },
} as const;

export function Badge({ label, tone = 'info' }: { label: string; tone?: keyof typeof tones }) {
  return (
    <View style={[styles.chip, { backgroundColor: tones[tone].bg }]}>
      <Text variant="chip" color={tones[tone].text}>
        {label}
      </Text>
    </View>
  );
}

export interface FilterChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  /** `pill` is the larger blue filter on the booking screens. */
  shape?: 'chip' | 'pill';
}

export function FilterChip({ label, selected, onPress, shape = 'chip' }: FilterChipProps) {
  const pill = shape === 'pill';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={styles.target}
    >
      <View
        style={[
          pill ? styles.pill : [styles.chip, { minWidth: touchTarget }],
          selected && (pill ? styles.pillOn : styles.chipOn),
        ]}
      >
        <Text
          variant="chip"
          color={selected ? 'white' : 'navy'}
          style={pill && { fontFamily: fonts.semiBold }}
        >
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  target: { minHeight: touchTarget, minWidth: touchTarget, justifyContent: 'center' },
  chip: {
    alignSelf: 'flex-start',
    alignItems: 'center',
    minHeight: 28,
    justifyContent: 'center',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.sm,
    backgroundColor: colors.white,
  },
  chipOn: { backgroundColor: colors.navy },
  pill: {
    minHeight: touchTarget,
    minWidth: 92,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  pillOn: { backgroundColor: colors.blue, borderColor: colors.blue },
});
