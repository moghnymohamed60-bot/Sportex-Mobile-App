import { Icon, Text, colors, fonts, touchTarget } from '@sportex/ui';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

export interface TextLinkProps {
  label: string;
  onPress: () => void;
  chevron?: boolean;
  /** Read out instead of the label, when the label alone is not clear. */
  hint?: string;
}

export function TextLink({ label, onPress, chevron = false, hint }: TextLinkProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={hint ?? label}
      onPress={onPress}
      style={({ pressed }) => [styles.link, pressed && { opacity: 0.6 }]}
    >
      <Text variant="row" color="ink" style={{ fontSize: 14 }}>
        {label}
      </Text>
      {chevron ? <Icon name="chevron" size={16} color={colors.ink} /> : null}
    </Pressable>
  );
}

export interface SectionProps {
  title: string;
  /** `title` is for Home, `heading` for the other screens, `label` for the title of a list. */
  size?: 'title' | 'heading' | 'label';
  /** Beside the title, such as the date. */
  subtitle?: string;
  note?: string;
  action?: TextLinkProps;
  children: ReactNode;
}

export function Section({ title, size = 'title', subtitle, note, action, children }: SectionProps) {
  return (
    <View style={{ gap: size === 'label' ? 10 : 12 }}>
      <View style={styles.head}>
        <Text
          variant={size === 'label' ? 'label' : 'cardTitle'}
          color={size === 'label' ? 'steel' : 'navy'}
          accessibilityRole="header"
          style={[
            !subtitle && { flex: 1 },
            size === 'label' ? { fontFamily: fonts.bold } : styles.title,
            size === 'heading' && { fontSize: 18 },
          ]}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text color="steel" style={{ flex: 1, fontSize: 15 }}>
            {subtitle}
          </Text>
        ) : null}
        {note ? (
          <Text variant="caption" color="steel" style={{ fontSize: 13 }}>
            {note}
          </Text>
        ) : null}
        {action ? <TextLink {...action} /> : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontFamily: fonts.bold, fontSize: 20 },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    minHeight: touchTarget,
    minWidth: touchTarget,
    marginVertical: -8,
  },
});
