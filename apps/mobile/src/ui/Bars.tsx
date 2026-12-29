import { Text, colors } from '@sportex/ui';
import { StyleSheet, View } from 'react-native';

/** One horizontal bar. The text beside it carries the value. */
export function Meter({
  percent,
  color = colors.blue,
  height = 8,
}: {
  percent: number;
  color?: string;
  height?: number;
}) {
  return (
    <View style={{ height, borderRadius: height / 2, backgroundColor: colors.bg }}>
      <View
        style={{
          width: `${Math.max(0, Math.min(100, percent))}%`,
          height,
          borderRadius: height / 2,
          backgroundColor: color,
        }}
      />
    </View>
  );
}

export interface Column {
  key: string;
  value: string;
  label: string;
  /** 0 to 1. The height of the bar. */
  size: number;
}

/** Vertical bars with the value above and the label below. The last one stands out. */
export function Columns({
  columns,
  height = 110,
  dark = false,
}: {
  columns: Column[];
  height?: number;
  /** On a navy card. */
  dark?: boolean;
}) {
  return (
    <View style={styles.columns}>
      {columns.map(({ key, value, label, size }, index) => {
        const last = index === columns.length - 1;
        return (
          <View
            key={key}
            accessible
            accessibilityLabel={`${label}: ${value}`}
            style={styles.column}
          >
            <Text
              variant={dark ? 'caption' : 'chip'}
              color={dark ? (last ? 'lime' : 'mist') : last ? 'ink' : 'navy'}
            >
              {value}
            </Text>
            <View
              style={[
                styles.bar,
                { height: Math.max(6, height * size) },
                dark && styles.barDark,
                last && { backgroundColor: dark ? colors.lime : colors.blue },
              ]}
            />
            <Text
              variant="caption"
              color={dark ? (last ? 'white' : 'mist') : 'steel'}
              numberOfLines={1}
              style={{ fontSize: dark ? 12 : 11 }}
            >
              {label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  columns: { flexDirection: 'row', gap: 10, alignItems: 'flex-end' },
  column: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 4 },
  bar: { alignSelf: 'stretch', borderRadius: 8, backgroundColor: colors.silver },
  barDark: { backgroundColor: 'rgba(255, 255, 255, 0.18)' },
});
