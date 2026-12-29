import { Pressable, StyleSheet, View } from 'react-native';
import { colors } from './tokens';

export interface ToggleProps {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}

export function Toggle({ label, value, onChange, disabled = false }: ToggleProps) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      aria-checked={value}
      aria-disabled={disabled}
      disabled={disabled}
      onPress={() => onChange(!value)}
      style={[styles.target, disabled && { opacity: 0.6 }]}
    >
      <View style={[styles.track, value && styles.on]}>
        <View style={styles.knob} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // 44 high to press. The margin keeps the row as high as the 32 of the track.
  target: { height: 44, marginVertical: -6, justifyContent: 'center' },
  track: {
    width: 52,
    height: 32,
    borderRadius: 16,
    paddingHorizontal: 4,
    justifyContent: 'center',
    alignItems: 'flex-start',
    backgroundColor: colors.toggleOff,
  },
  on: { alignItems: 'flex-end', backgroundColor: colors.blue },
  knob: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.white },
});
