import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';
import { colors, fonts, gutter, shadows } from './tokens';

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
      style={[styles.tabs, { paddingBottom: Math.max(bottom, 16) }]}
    >
      {items.map((item) => {
        const active = item.key === activeKey;
        return (
          <Pressable
            key={item.key}
            accessibilityRole="tab"
            accessibilityLabel={item.label}
            accessibilityState={{ selected: active }}
            onPress={() => onSelect(item.key)}
            style={styles.tab}
          >
            <View style={[styles.pill, active && { backgroundColor: colors.tint }]}>
              <Icon name={item.icon} size={22} color={active ? colors.ink : colors.steel} />
            </View>
            <Text
              variant="caption"
              color={active ? 'ink' : 'steel'}
              numberOfLines={1}
              style={active && { fontFamily: fonts.semiBold }}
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
    <View style={[styles.action, { paddingBottom: Math.max(bottom + 6, 16) }]}>{children}</View>
  );
}

const styles = StyleSheet.create({
  tabs: {
    flexDirection: 'row',
    paddingTop: 16,
    paddingHorizontal: 3,
    backgroundColor: colors.white,
    boxShadow: shadows.bar,
  },
  tab: { flex: 1, height: 64, paddingTop: 2, alignItems: 'center', gap: 4 },
  pill: {
    width: 36,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  action: {
    gap: 12,
    paddingTop: 16,
    paddingHorizontal: gutter,
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
    backgroundColor: colors.white,
  },
});
