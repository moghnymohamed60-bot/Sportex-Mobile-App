import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Text';
import { colors, radius } from './tokens';

export interface SegmentsProps<T extends string> {
  /** Read out for the group. */
  label: string;
  options: { value: T; label: string }[];
  value: T | undefined;
  onChange: (value: T) => void;
}

/** One choice out of a few, side by side. */
export function Segments<T extends string>(props: SegmentsProps<T>) {
  const { label, options, value, onChange } = props;
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.group}>
      {options.map((option) => {
        const on = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            aria-checked={on}
            onPress={() => onChange(option.value)}
            style={[styles.option, on && { backgroundColor: colors.navy }]}
          >
            <Text variant={on ? 'row' : 'body'} color={on ? 'white' : 'steel'} style={styles.text}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  option: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
  },
  text: { fontSize: 14, lineHeight: undefined },
});
