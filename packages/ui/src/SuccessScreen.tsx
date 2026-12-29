import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from './Button';
import { Icon } from './Icon';
import { Text } from './Text';
import { colors, fonts, radius, touchTarget } from './tokens';

interface Action {
  label: string;
  onPress: () => void;
}

export interface SuccessScreenProps {
  title: string;
  subtitle?: string;
  card?: { title: string; details?: string };
  /** Text button in the top corner. */
  done?: Action;
  primary: Action;
  secondary?: Action & { as: 'button' | 'link' };
}

export function SuccessScreen(props: SuccessScreenProps) {
  const { title, subtitle, card, done, primary, secondary } = props;
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top, paddingBottom: Math.max(insets.bottom + 8, 42) },
      ]}
    >
      <View style={styles.top}>
        {done ? (
          <Pressable accessibilityRole="button" onPress={done.onPress} style={styles.done}>
            <Text variant="cardTitle" color="ink">
              {done.label}
            </Text>
          </Pressable>
        ) : null}
      </View>
      <View style={styles.message}>
        <View style={styles.icon}>
          <Icon name="check" color={colors.white} />
        </View>
        <Text variant="title" accessibilityRole="header" style={styles.center}>
          {title}
        </Text>
        {subtitle ? (
          <Text color="steel" style={styles.center}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {card ? (
        <View style={styles.card}>
          <Text variant="cardTitle" style={{ fontFamily: fonts.bold }}>
            {card.title}
          </Text>
          {card.details ? (
            <Text color="steel" style={{ fontSize: 13, lineHeight: 19.5 }}>
              {card.details}
            </Text>
          ) : null}
        </View>
      ) : null}
      <View style={styles.spacer} />
      <View style={{ gap: 12 }}>
        <Button title={primary.label} onPress={primary.onPress} />
        {secondary ? (
          <Button
            title={secondary.label}
            variant={secondary.as === 'link' ? 'link' : 'secondary'}
            onPress={secondary.onPress}
          />
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, paddingHorizontal: 30 },
  top: { height: touchTarget, alignItems: 'flex-end' },
  done: { minWidth: 64, height: touchTarget, alignItems: 'flex-end', justifyContent: 'center' },
  message: { alignItems: 'center', gap: 12, paddingTop: 40, paddingBottom: 28 },
  icon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.blue,
  },
  center: { textAlign: 'center' },
  card: {
    gap: 6,
    paddingHorizontal: 20,
    paddingVertical: 18,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.white,
  },
  spacer: { flexGrow: 1, minHeight: 24 },
});
