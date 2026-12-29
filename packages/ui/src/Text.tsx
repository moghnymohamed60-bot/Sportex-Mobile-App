import { Text as NativeText, type TextProps as NativeTextProps } from 'react-native';
import { colors, fonts } from './tokens';

const variants = {
  display: { fontFamily: fonts.bold, fontSize: 28 },
  title: { fontFamily: fonts.bold, fontSize: 24 },
  heading: { fontFamily: fonts.bold, fontSize: 22 },
  sheetTitle: { fontFamily: fonts.bold, fontSize: 20 },
  cardTitle: { fontFamily: fonts.semiBold, fontSize: 17 },
  row: { fontFamily: fonts.semiBold, fontSize: 15 },
  input: { fontFamily: fonts.medium, fontSize: 15 },
  body: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20.3 },
  label: { fontFamily: fonts.semiBold, fontSize: 13 },
  caption: { fontFamily: fonts.medium, fontSize: 12 },
  chip: { fontFamily: fonts.bold, fontSize: 12 },
} as const;

export interface TextProps extends NativeTextProps {
  variant?: keyof typeof variants;
  color?: keyof typeof colors;
}

export function Text({ variant = 'body', color = 'navy', style, ...rest }: TextProps) {
  return <NativeText {...rest} style={[variants[variant], { color: colors[color] }, style]} />;
}
