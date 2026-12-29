import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Text } from './Text';
import { colors, fonts, radius, touchTarget } from './tokens';

type Variant = 'primary' | 'secondary' | 'link' | 'destructive';

export interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: Variant;
  /** `bar` is the button in an action bar, `small` sits inside a card. */
  size?: 'regular' | 'bar' | 'small';
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
}

const textColor = { primary: 'white', secondary: 'ink', link: 'ink', destructive: 'red' } as const;

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'regular',
  disabled = false,
  loading = false,
  style,
}: ButtonProps) {
  const inactive = disabled || loading;
  const color = textColor[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        variant === 'link' || variant === 'destructive' ? styles.text : styles[size],
        variant === 'primary' && styles.primary,
        variant === 'secondary' && styles.secondary,
        (pressed || disabled) && styles.dim,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors[color]} />
      ) : (
        <Text
          color={color}
          style={{
            fontFamily: size === 'bar' ? fonts.bold : fonts.semiBold,
            fontSize: size === 'small' ? 12 : 16,
            lineHeight: undefined,
          }}
        >
          {title}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  regular: { minHeight: 54, borderRadius: radius.lg },
  bar: { minHeight: 52, borderRadius: radius.md },
  small: { minHeight: 47, borderRadius: 11 },
  text: { minHeight: touchTarget },
  primary: { backgroundColor: colors.blue },
  secondary: { backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.blue },
  dim: { opacity: 0.6 },
});
