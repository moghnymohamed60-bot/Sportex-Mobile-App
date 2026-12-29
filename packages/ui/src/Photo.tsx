import { Image } from 'expo-image';
import { useId, useState, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { colors, motion, space } from './tokens';

const ratios = { card: 16 / 9, header: 4 / 3, square: 1 } as const;

export interface PhotoProps {
  /** From the server. Without one, the space stays grey. */
  url: string | null;
  /** Says what is on the photo. Leave it out where a button around it already has a label. */
  alt?: string | null;
  /** Shown until the photo is there. */
  blurhash?: string | null;
  /** `card` is 16:9, `header` is 4:3. */
  ratio?: keyof typeof ratios;
  style?: StyleProp<ViewStyle>;
  /** Text at the bottom, on a navy shade. */
  children?: ReactNode;
}

/** A signed link changes every hour, the file behind it does not. */
function cacheKeyOf(url: string) {
  const { origin, pathname, searchParams } = new URL(url);
  return `${origin}${pathname}?${searchParams.get('key') ?? ''}`;
}

export function Photo({ url, alt, blurhash, ratio = 'card', style, children }: PhotoProps) {
  const shade = useId();
  const [broken, setBroken] = useState<string>();
  return (
    <View style={[styles.frame, { aspectRatio: ratios[ratio] }, style]}>
      {url && broken !== url ? (
        <Image
          source={{ uri: url, cacheKey: cacheKeyOf(url) }}
          placeholder={blurhash ? { blurhash } : null}
          placeholderContentFit="cover"
          contentFit="cover"
          cachePolicy="memory-disk"
          transition={motion.duration}
          onError={() => setBroken(url)}
          accessible={!!alt}
          accessibilityLabel={alt ?? ''}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      {children ? (
        <>
          <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
            <Defs>
              <LinearGradient id={shade} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={colors.navy} stopOpacity={0} />
                <Stop offset="0.6" stopColor={colors.navy} stopOpacity={0.6} />
                <Stop offset="1" stopColor={colors.navy} stopOpacity={0.6} />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill={`url(#${shade})`} />
          </Svg>
          <View style={styles.text}>{children}</View>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden', backgroundColor: colors.greyTint },
  text: { position: 'absolute', start: 0, end: 0, bottom: 0, gap: space.xs, padding: space.lg },
});
