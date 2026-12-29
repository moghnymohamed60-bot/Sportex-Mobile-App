import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Text } from './Text';
import { colors, fonts } from './tokens';

const outerLane =
  'M72.2526 11.8232H55.8316C43.6372 11.8232 31.9423 16.6674 23.3196 25.2901C14.6968 33.9128 9.85263 45.6077 9.85263 57.8021C9.85263 69.9965 14.6968 81.6914 23.3196 90.3141C31.9423 98.9369 43.6372 103.781 55.8316 103.781H100.168C112.363 103.781 124.058 98.9369 132.68 90.3141C141.303 81.6914 146.147 69.9965 146.147 57.8021V43.0232';
const innerLane =
  'M85.3895 39.7389H55.8316C51.0409 39.7389 46.4465 41.642 43.059 45.0295C39.6715 48.417 37.7684 53.0115 37.7684 57.8021C37.7684 62.5928 39.6715 67.1872 43.059 70.5747C46.4465 73.9622 51.0409 75.8653 55.8316 75.8653H100.168C104.959 75.8653 109.554 73.9622 112.941 70.5747C116.329 67.1872 118.232 62.5928 118.232 57.8021V51.2337';
const closingPoint =
  'M114.947 25.6168C121.659 25.6168 127.099 20.1764 127.099 13.4653C127.099 6.75413 121.659 1.31368 114.947 1.31368C108.236 1.31368 102.796 6.75413 102.796 13.4653C102.796 20.1764 108.236 25.6168 114.947 25.6168Z';

const ink = { light: colors.navy, dark: colors.bg } as const;

export interface LogoSymbolProps {
  on?: 'light' | 'dark';
  /** At least 24. */
  height: number;
  /** The splash animation starts with the closing point alone. */
  dotOnly?: boolean;
}

export function LogoSymbol({ on = 'light', height, dotOnly = false }: LogoSymbolProps) {
  const lane = { strokeWidth: 16.4211, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  return (
    <Svg
      width={(156 / 113.634) * height}
      height={height}
      viewBox="0 0 156 113.634"
      fill="none"
      style={{ flexShrink: 0 }}
    >
      {dotOnly ? null : (
        <>
          <Path d={outerLane} stroke={ink[on]} {...lane} />
          <Path d={innerLane} stroke={colors.blue} {...lane} />
        </>
      )}
      <Path
        d={closingPoint}
        fill={colors.lime}
        stroke={on === 'light' ? ink.light : undefined}
        strokeWidth={on === 'light' ? 2.62737 : 0}
      />
    </Svg>
  );
}

export interface LogoProps {
  /** The background the logo sits on. */
  on?: 'light' | 'dark';
  /** Height of the symbol. */
  height?: number;
  /** Only where the logo is large. */
  tagline?: string;
}

/** The horizontal logo: symbol, wordmark and an optional tagline. */
export function Logo({ on = 'light', height = 32, tagline }: LogoProps) {
  const scale = height / 113.634;
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={tagline ? `Sportex. ${tagline}` : 'Sportex'}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 24 * scale }}
    >
      <LogoSymbol on={on} height={height} />
      <View style={tagline ? { height, justifyContent: 'space-between' } : undefined}>
        <Text
          style={{
            fontFamily: fonts.wordmark,
            fontSize: 80.8 * scale,
            lineHeight: 80.8 * scale,
            letterSpacing: -0.808 * scale,
            color: ink[on],
          }}
        >
          Sportex
        </Text>
        {tagline ? (
          <Text
            style={{
              fontFamily: fonts.tagline,
              fontSize: 24.5 * scale,
              lineHeight: 29.4 * scale,
              color: ink[on],
              opacity: 0.72,
            }}
          >
            {tagline}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
