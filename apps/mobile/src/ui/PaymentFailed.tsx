import { BottomSheet, Button, Icon, Text, colors } from '@sportex/ui';
import { StyleSheet, View } from 'react-native';

interface Action {
  label: string;
  onPress: () => void;
}

/** Opens over a checkout when the provider says that the payment did not work. */
export function PaymentFailed(props: {
  visible: boolean;
  title: string;
  text: string;
  retry: Action;
  leave: Action;
}) {
  const { visible, title, text, retry, leave } = props;
  return (
    <BottomSheet visible={visible} closeLabel={leave.label} onClose={leave.onPress}>
      <View style={styles.content} accessibilityRole="alert">
        <View style={styles.icon}>
          <Icon name="info" size={24} color={colors.red} />
        </View>
        <Text variant="cardTitle" accessibilityRole="header" style={styles.center}>
          {title}
        </Text>
        <Text color="steel" style={styles.center}>
          {text}
        </Text>
        <Button title={retry.label} size="card" style={styles.stretch} onPress={retry.onPress} />
        <Button
          title={leave.label}
          variant="link"
          size="link"
          style={styles.stretch}
          onPress={leave.onPress}
        />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  content: { alignItems: 'center', gap: 12 },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.redTint,
  },
  center: { textAlign: 'center' },
  stretch: { alignSelf: 'stretch' },
});
