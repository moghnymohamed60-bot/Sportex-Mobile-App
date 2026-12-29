import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon } from './Icon';
import { Text } from './Text';
import { colors, radius, space, touchTarget } from './tokens';

export function BackButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.back, pressed && { backgroundColor: colors.greyTint }]}
    >
      <Icon name="back" color={colors.navy} />
    </Pressable>
  );
}

export interface HeaderProps {
  title: string;
  subtitle?: string;
  /** With `back` the title is smaller and sits beside the button. */
  back?: { label: string; onPress: () => void };
  trailing?: ReactNode;
}

export function Header({ title, subtitle, back, trailing }: HeaderProps) {
  return (
    <View style={styles.header}>
      {back ? <BackButton {...back} /> : null}
      <View style={styles.titles}>
        <Text variant={back ? 'title' : 'display'} accessibilityRole="header">
          {title}
        </Text>
        {subtitle ? <Text color="steel">{subtitle}</Text> : null}
      </View>
      {trailing}
    </View>
  );
}

const styles = StyleSheet.create({
  back: {
    width: touchTarget,
    height: touchTarget,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  titles: { flex: 1 },
});
