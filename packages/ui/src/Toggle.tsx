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
      hitSlop={{ top: 6, bottom: 6 }}
      onPress={() => onChange(!value)}
      style={[styles.track, value && styles.on, disabled && { opacity: 0.6 }]}
    >
      <View style={styles.knob} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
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
