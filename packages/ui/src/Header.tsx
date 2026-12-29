import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon } from './Icon';
import { Text } from './Text';
import { colors, radius, touchTarget } from './tokens';

export function BackButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.back, pressed && { opacity: 0.6 }]}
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
        <Text variant={back ? 'heading' : 'display'} accessibilityRole="header">
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" color="steel" style={styles.subtitle}>
            {subtitle}
          </Text>
        ) : null}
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
    borderColor: colors.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  titles: { flex: 1 },
  subtitle: { fontSize: 13 },
});
