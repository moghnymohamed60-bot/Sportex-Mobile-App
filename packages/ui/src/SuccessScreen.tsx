import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from './Button';
import { Icon } from './Icon';
import { Text } from './Text';
import { colors, gutter, radius, shadows, space, touchTarget } from './tokens';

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
        { paddingTop: insets.top, paddingBottom: Math.max(insets.bottom + space.sm, space.xxxl) },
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
          <Icon name="check" size={32} color={colors.white} />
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
          <Text variant="cardTitle">{card.title}</Text>
          {card.details ? <Text color="steel">{card.details}</Text> : null}
        </View>
      ) : null}
      <View style={styles.spacer} />
      <View style={{ gap: space.md }}>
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
  content: { flexGrow: 1, paddingHorizontal: gutter },
  top: { height: touchTarget, alignItems: 'flex-end' },
  done: { minWidth: 64, height: touchTarget, alignItems: 'flex-end', justifyContent: 'center' },
  message: { alignItems: 'center', gap: space.md, paddingTop: 40, paddingBottom: space.xxl },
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
    gap: space.xs,
    padding: space.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    boxShadow: shadows.card,
    backgroundColor: colors.white,
  },
  spacer: { flexGrow: 1, minHeight: space.xxl },
});
