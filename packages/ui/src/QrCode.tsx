import { create } from 'qrcode';
import { useMemo } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors } from './tokens';

/** Empty modules around the code, which scanners need to find it. */
const QUIET = 4;

/** `size` is the largest size. Whole pixels per module keep the edges sharp for a scanner. */
export function QrCode({ value, size, label }: { value: string; size: number; label: string }) {
  const { path, side } = useMemo(() => {
    const { modules } = create(value, { errorCorrectionLevel: 'M' });
    let squares = '';
    for (let y = 0; y < modules.size; y++) {
      for (let x = 0; x < modules.size; x++) {
        if (modules.data[y * modules.size + x]) squares += `M${x + QUIET} ${y + QUIET}h1v1h-1z`;
      }
    }
    return { path: squares, side: modules.size + QUIET * 2 };
  }, [value]);
  const drawn = Math.max(1, Math.floor(size / side)) * side;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label}>
      <Svg width={drawn} height={drawn} viewBox={`0 0 ${side} ${side}`}>
        <Path d={`M0 0h${side}v${side}h-${side}z`} fill={colors.white} />
        <Path d={path} fill={colors.navy} />
      </Svg>
    </View>
  );
}
