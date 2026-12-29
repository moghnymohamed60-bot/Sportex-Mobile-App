import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Card } from './Card';
import { Photo, type PhotoProps } from './Photo';
import { space, pressedStyle } from './tokens';

export interface PhotoCardProps {
  /** Without one, the card has only its text. */
  photo: Pick<PhotoProps, 'url' | 'alt' | 'blurhash'> | null;
  /** Makes the whole card a button, with `label` read out for it. */
  onPress?: () => void;
  label?: string;
  children: ReactNode;
}

/** A 16:9 photo with the details below it. */
export function PhotoCard({ photo, onPress, label, children }: PhotoCardProps) {
  const card = (
    <Card style={styles.card}>
      {photo ? <Photo {...photo} /> : null}
      <View style={styles.body}>{children}</View>
    </Card>
  );
  if (!onPress) return card;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => pressed && pressedStyle}
    >
      {card}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { padding: 0, overflow: 'hidden' },
  body: { gap: space.xs, padding: space.lg },
});
