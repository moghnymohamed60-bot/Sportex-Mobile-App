import { Children, type ReactNode } from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';
import { Text } from './Text';
import { colors, radius, shadows } from './tokens';

export function Card({ style, ...rest }: ViewProps) {
  return <View {...rest} style={[styles.card, style]} />;
}

/** The larger, flat card of the member screens. */
export function Panel({ style, ...rest }: ViewProps) {
  return <View {...rest} style={[styles.panel, style]} />;
}

/** Rows in one panel, with a line between them. */
export function ListPanel({ children }: { children: ReactNode }) {
  const rows = Children.toArray(children);
  return (
    <Panel style={styles.list}>
      {rows.map((row, index) => (
        <View key={index} style={index > 0 && styles.line}>
          {row}
        </View>
      ))}
    </Panel>
  );
}

export function StatTile({ value, label }: { value: string; label: string }) {
  return (
    <View accessible accessibilityLabel={`${label}: ${value}`} style={styles.stat}>
      <Text variant="sheetTitle">{value}</Text>
      <Text variant="caption" color="steel">
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: 13,
    boxShadow: shadows.card,
  },
  panel: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.hairline,
    borderRadius: radius.xl,
    padding: 20,
  },
  list: { paddingHorizontal: 16, paddingVertical: 4 },
  line: { borderTopWidth: 1, borderTopColor: colors.hairline },
  stat: {
    flex: 1,
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
});
