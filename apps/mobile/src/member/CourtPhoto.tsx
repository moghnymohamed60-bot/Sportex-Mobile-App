import { colors } from '@sportex/ui';
import { Image } from 'react-native';

/** Decorative. The name of the court is always beside it. */
export function CourtPhoto({ url, height }: { url: string | null; height: number }) {
  return (
    <Image
      source={url ? { uri: url } : undefined}
      accessible={false}
      style={{ height, borderRadius: 12, backgroundColor: colors.navy }}
    />
  );
}
