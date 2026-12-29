import { I18nManager } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { icons } from './icons.gen';
import { colors } from './tokens';

export type IconName = keyof typeof icons;

/** Icons that point along the reading direction, so they flip in Arabic. */
const directional: ReadonlySet<IconName> = new Set<IconName>(['back', 'chevron', 'return']);

export interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
}

/** Decorative, 20 points and the colour of the text beside it. Give the control around it an accessibility label. */
export function Icon({ name, size = 20, color = colors.steel }: IconProps) {
  const icon = icons[name];
  const flip = I18nManager.isRTL && directional.has(name);
  return (
    <Svg
      width={size}
      height={size}
      viewBox={`0 0 ${icon.size} ${icon.size}`}
      fill="none"
      style={flip ? { transform: [{ scaleX: -1 }] } : undefined}
    >
      {icon.paths.map((d) => (
        <Path
          key={d}
          d={d}
          stroke={color}
          strokeWidth={icon.strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </Svg>
  );
}

/** The mark beside the name of an official club account. */
export function VerifiedBadge() {
  return (
    <Svg width={16} height={16} viewBox="0 0 16 16" fill="none">
      <Path
        d="M8 1.33333L9.6 2.8L11.7333 2.53333L12.1333 4.66667L14 5.73333L13.0667 7.66667L14 9.6L12.1333 10.6667L11.7333 12.8L9.6 12.5333L8 14.6667L6.4 13.2L4.26667 13.4667L3.86667 11.3333L2 10.2667L2.93333 8.33333L2 6.4L3.86667 5.33333L4.26667 3.2L6.4 3.46667L8 1.33333Z"
        fill={colors.blue}
      />
      <Path
        d="M5.66667 8L7.26667 9.6L10.3333 6.4"
        stroke={colors.white}
        strokeWidth={1.33333}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
