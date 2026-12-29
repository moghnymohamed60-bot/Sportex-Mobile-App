import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';
import { colors, gutter, space } from './tokens';

export interface TabItem {
  key: string;
  label: string;
  icon: IconName;
}

export interface TabBarProps {
  items: readonly TabItem[];
  activeKey: string;
  onSelect: (key: string) => void;
}

export function TabBar({ items, activeKey, onSelect }: TabBarProps) {
  const { bottom } = useSafeAreaInsets();
  return (
    <View
      accessibilityRole="tablist"
      style={[styles.tabs, { paddingBottom: Math.max(bottom, space.sm) }]}
    >
      {items.map((item) => {
        const active = item.key === activeKey;
        return (
          <Pressable
            key={item.key}
            accessibilityRole="tab"
            accessibilityLabel={item.label}
            aria-selected={active}
            onPress={() => onSelect(item.key)}
            style={styles.tab}
          >
            <View style={[styles.pill, active && { backgroundColor: colors.tint }]}>
              <Icon name={item.icon} color={active ? colors.ink : colors.steel} />
            </View>
            <Text
              variant={active ? 'chip' : 'caption'}
              color={active ? 'ink' : 'steel'}
              numberOfLines={1}
            >
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Holds the main button at the bottom of a screen. */
export function ActionBar({ children }: { children: ReactNode }) {
  const { bottom } = useSafeAreaInsets();
  return (
    <View style={[styles.action, { paddingBottom: Math.max(bottom + space.sm, space.lg) }]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: {
    flexDirection: 'row',
    paddingTop: space.sm,
    paddingHorizontal: space.xs,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.white,
  },
  tab: { flex: 1, height: 56, alignItems: 'center', gap: space.xs },
  pill: {
    width: 48,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  action: {
    gap: space.md,
    paddingTop: space.lg,
    paddingHorizontal: gutter,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.white,
  },
});
