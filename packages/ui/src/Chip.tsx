import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Text';
import { colors, radius, space, touchTarget } from './tokens';

const tones = {
  success: { bg: colors.limeTint, text: 'limeDark' },
  positive: { bg: colors.greenTint, text: 'green' },
  warning: { bg: colors.amberTint, text: 'amber' },
  danger: { bg: colors.redTint, text: 'red' },
  info: { bg: colors.tint, text: 'ink' },
  plain: { bg: colors.white, text: 'navy' },
  grey: { bg: colors.greyTint, text: 'navy' },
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
  /** `pill` is the larger blue filter on the booking screens, `box` an answer in a form. */
  shape?: 'chip' | 'pill' | 'box';
}

export function FilterChip({ label, selected, onPress, shape = 'chip' }: FilterChipProps) {
  const pill = shape === 'pill';
  const box = shape === 'box';
  return (
    <Pressable
      accessibilityRole={box ? 'radio' : 'button'}
      accessibilityLabel={label}
      {...(box ? { 'aria-checked': selected } : { accessibilityState: { selected } })}
      onPress={onPress}
      style={styles.target}
    >
      <View
        style={[
          pill ? styles.pill : [styles.chip, { minWidth: touchTarget }, box && styles.box],
          selected && (pill ? styles.pillOn : styles.chipOn),
        ]}
      >
        <Text variant={pill || box ? 'label' : 'chip'} color={selected ? 'white' : 'navy'}>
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
    minHeight: 24,
    justifyContent: 'center',
    paddingHorizontal: space.sm,
    paddingVertical: space.xs,
    borderRadius: radius.sm,
    backgroundColor: colors.white,
  },
  box: {
    minHeight: touchTarget,
    paddingHorizontal: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipOn: { backgroundColor: colors.navy },
  pill: {
    minHeight: touchTarget,
    minWidth: 72,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  pillOn: { backgroundColor: colors.blue, borderColor: colors.blue },
});
