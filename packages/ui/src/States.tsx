import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Button } from './Button';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';
import { colors } from './tokens';

export function LoadingState({ label }: { label: string }) {
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      style={styles.state}
    >
      <ActivityIndicator size="large" color={colors.blue} />
    </View>
  );
}

export interface MessageStateProps {
  title: string;
  message?: string;
  icon?: IconName;
  /** For an error or no connection this is the retry. */
  action?: { label: string; onPress: () => void };
}

/** Empty, error and offline screens. */
export function MessageState({ title, message, icon = 'info', action }: MessageStateProps) {
  return (
    <View style={styles.state}>
      <View style={styles.icon}>
        <Icon name={icon} size={28} color={colors.ink} />
      </View>
      <Text variant="cardTitle" accessibilityRole="header" style={styles.center}>
        {title}
      </Text>
      {message ? (
        <Text color="steel" style={styles.center}>
          {message}
        </Text>
      ) : null}
      {action ? (
        <Button
          title={action.label}
          variant="secondary"
          onPress={action.onPress}
          style={styles.action}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  state: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 30 },
  icon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.tint,
  },
  center: { textAlign: 'center' },
  action: { alignSelf: 'stretch', marginTop: 12 },
});
