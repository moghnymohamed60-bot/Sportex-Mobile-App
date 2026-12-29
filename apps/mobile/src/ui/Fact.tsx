import { Text, colors, fonts, space } from '@sportex/ui';
import { StyleSheet, View } from 'react-native';

/** A label at the start of the line and its value at the end. */
export function Fact(props: { label: string; value: string; color?: keyof typeof colors }) {
  return (
    <View accessible style={styles.row}>
      <Text variant="caption" color="steel">
        {props.label}
      </Text>
      <Text variant="caption" color={props.color} style={styles.value}>
        {props.value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
  },
  value: { flexShrink: 1, textAlign: 'right', fontFamily: fonts.semiBold },
});
