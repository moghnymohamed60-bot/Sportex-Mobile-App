import {
  StyleSheet,
  Text as NativeText,
  type TextProps as NativeTextProps,
  type TextStyle,
} from 'react-native';
import { colors, fonts } from './tokens';

/** Five sizes: 28, 20, 16, 14 and 12. Regular for reading, semibold for titles. */
const variants = {
  display: { fontFamily: fonts.semiBold, fontSize: 28, lineHeight: 40 },
  title: { fontFamily: fonts.semiBold, fontSize: 20, lineHeight: 30 },
  cardTitle: { fontFamily: fonts.semiBold, fontSize: 16, lineHeight: 26 },
  input: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 26 },
  row: { fontFamily: fonts.semiBold, fontSize: 14, lineHeight: 22 },
  label: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 22 },
  body: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 22 },
  caption: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 18 },
  chip: { fontFamily: fonts.semiBold, fontSize: 12, lineHeight: 18 },
} as const satisfies Record<string, TextStyle>;

export interface TextProps extends NativeTextProps {
  variant?: keyof typeof variants;
  color?: keyof typeof colors;
}

export function Text({ variant = 'body', color = 'navy', style, ...rest }: TextProps) {
  return (
    <NativeText
      {...rest}
      style={StyleSheet.flatten([variants[variant], { color: colors[color] }, style])}
    />
  );
}
