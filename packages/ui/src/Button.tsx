import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';
import { colors, radius, space } from './tokens';

/** Text, background, background while pressed, and outline. */
const looks = {
  primary: { text: 'white', bg: 'blue', pressed: 'ink' },
  secondary: { text: 'ink', bg: 'white', pressed: 'tint', line: 'blue' },
  /** Beside a primary button, for a step on the way. */
  dark: { text: 'white', bg: 'navy', pressed: 'steel' },
  /** Text only. */
  link: { text: 'ink', pressed: 'tint' },
  /** Text only, for an action that removes something. */
  destructive: { text: 'red', pressed: 'redTint' },
  danger: { text: 'red', bg: 'redTint', pressed: 'redSoft' },
  /** White on red, for a report that must not wait. */
  alarm: { text: 'white', bg: 'red', pressed: 'redDark' },
  /** Red outline, for the way to such a report. */
  alarmOutline: { text: 'red', bg: 'white', pressed: 'redTint', line: 'red' },
  /** On a navy card. */
  white: { text: 'navy', bg: 'white', pressed: 'greyTint' },
} as const satisfies Record<
  string,
  Record<'text' | 'pressed', keyof typeof colors> &
    Partial<Record<'bg' | 'line', keyof typeof colors>>
>;

export interface ButtonProps {
  title: string;
  /** Read out instead of the title, when the title alone is not clear. */
  label?: string;
  onPress: () => void;
  variant?: keyof typeof looks;
  icon?: IconName;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Button({
  title,
  label = title,
  onPress,
  variant = 'primary',
  icon,
  disabled = false,
  loading = false,
  style,
}: ButtonProps) {
  const inactive = disabled || loading;
  const look: { text: keyof typeof colors; bg?: keyof typeof colors; line?: keyof typeof colors } =
    looks[variant];
  const color = disabled ? 'steel' : look.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      aria-disabled={inactive}
      aria-busy={loading}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        look.bg && { backgroundColor: colors[look.bg] },
        look.line && { borderWidth: 1, borderColor: colors[look.line] },
        disabled && look.bg && styles.disabled,
        pressed && {
          backgroundColor: colors[looks[variant].pressed],
          transform: [{ scale: 0.98 }],
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors[color]} />
      ) : (
        <>
          {icon ? <Icon name={icon} color={colors[color]} /> : null}
          <Text variant="cardTitle" color={color} style={styles.title}>
            {title}
          </Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    gap: space.sm,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: space.lg,
    borderRadius: radius.md,
  },
  title: { flexShrink: 1, textAlign: 'center' },
  disabled: { backgroundColor: colors.greyTint, borderColor: colors.greyTint },
});
