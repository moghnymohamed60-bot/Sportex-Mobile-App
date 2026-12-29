import { Children, type ReactNode } from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';
import { Text } from './Text';
import { colors, radius, shadows, space } from './tokens';

/** The one card of the app. */
export function Card({ style, ...rest }: ViewProps) {
  return <View {...rest} style={[styles.card, style]} />;
}

/** Rows in one card, with a line between them. */
export function ListPanel({ children }: { children: ReactNode }) {
  const rows = Children.toArray(children);
  return (
    <Card style={styles.list}>
      {rows.map((row, index) => (
        <View key={index} style={index > 0 && styles.line}>
          {row}
        </View>
      ))}
    </Card>
  );
}

export function StatTile({ value, label }: { value: string; label: string }) {
  return (
    <View accessible accessibilityLabel={`${label}: ${value}`} style={styles.stat}>
      <Text variant="title">{value}</Text>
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
    padding: space.lg,
    boxShadow: shadows.card,
  },
  list: { paddingVertical: space.xs },
  line: { borderTopWidth: 1, borderTopColor: colors.border },
  stat: {
    flex: 1,
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    padding: space.md,
  },
});
