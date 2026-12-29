import { I18nManager } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { icons } from './icons.gen';
import { colors } from './tokens';

export type IconName = keyof typeof icons;

/** Icons that point along the reading direction, so they flip in Arabic. */
const directional: ReadonlySet<IconName> = new Set<IconName>(['back', 'chevron']);

export interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
}

/** Decorative. Give the control around it an accessibility label. */
export function Icon({ name, size, color = colors.steel }: IconProps) {
  const icon = icons[name];
  const flip = I18nManager.isRTL && directional.has(name);
  return (
    <Svg
      width={size ?? icon.size}
      height={size ?? icon.size}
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
