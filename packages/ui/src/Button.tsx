import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';
import { colors, fonts, radius, touchTarget } from './tokens';

type Variant =
  | 'primary'
  | 'secondary'
  | 'link'
  | 'destructive'
  | 'danger'
  /** White on red, for a report that must not wait. */
  | 'alarm'
  /** Red outline, for the way to such a report. */
  | 'alarmOutline'
  /** On a navy card. */
  | 'white';

export interface ButtonProps {
  title: string;
  /** Read out instead of the title, when the title alone is not clear. */
  label?: string;
  onPress: () => void;
  variant?: Variant;
  /**
   * `bar` is the button in an action bar, `card` is the main button of a form card,
   * `small` sits inside a list card and `link` is a smaller text button.
   */
  size?: 'regular' | 'bar' | 'card' | 'small' | 'link';
  icon?: IconName;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
}

const textColor = {
  primary: 'white',
  secondary: 'ink',
  link: 'ink',
  destructive: 'red',
  danger: 'red',
  alarm: 'white',
  alarmOutline: 'red',
  white: 'navy',
} as const;

const fontSizes = { regular: 16, bar: 16, card: 14, small: 12, link: 14 } as const;

export function Button({
  title,
  label = title,
  onPress,
  variant = 'primary',
  size = 'regular',
  icon,
  disabled = false,
  loading = false,
  style,
}: ButtonProps) {
  const inactive = disabled || loading;
  const color = textColor[variant];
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
        variant === 'link' || variant === 'destructive' ? styles.text : styles[size],
        variant === 'primary' && styles.primary,
        variant === 'secondary' && styles.secondary,
        variant === 'danger' && styles.danger,
        variant === 'alarm' && styles.alarm,
        variant === 'alarmOutline' && styles.alarmOutline,
        variant === 'white' && { backgroundColor: colors.white },
        (pressed || disabled) && styles.dim,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors[color]} />
      ) : (
        <>
          {icon ? <Icon name={icon} size={20} color={colors[color]} /> : null}
          <Text
            color={color}
            style={{
              fontFamily: size === 'bar' ? fonts.bold : fonts.semiBold,
              fontSize: fontSizes[size],
              lineHeight: undefined,
            }}
          >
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
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  regular: { minHeight: 54, borderRadius: radius.lg },
  bar: { minHeight: 52, borderRadius: radius.md },
  card: { minHeight: 50, borderRadius: radius.sm },
  small: { minHeight: 47, borderRadius: 11 },
  alarm: { backgroundColor: colors.red },
  alarmOutline: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.red },
  danger: { backgroundColor: colors.redTint },
  link: { minHeight: touchTarget },
  text: { minHeight: touchTarget },
  primary: { backgroundColor: colors.blue },
  secondary: { backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.blue },
  dim: { opacity: 0.6 },
});
