import { Icon, Text, colors, space, touchTarget, pressedStyle } from '@sportex/ui';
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
      style={({ pressed }) => [styles.link, pressed && pressedStyle]}
    >
      <Text variant="row" color="ink">
        {label}
      </Text>
      {chevron ? <Icon name="chevron" color={colors.ink} /> : null}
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
    <View style={styles.section}>
      <View style={styles.head}>
        <Text
          variant={size === 'title' ? 'title' : size === 'label' ? 'row' : 'cardTitle'}
          color={size === 'label' ? 'steel' : 'navy'}
          accessibilityRole="header"
          style={!subtitle && { flex: 1 }}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text color="steel" style={{ flex: 1 }}>
            {subtitle}
          </Text>
        ) : null}
        {note ? <Text color="steel">{note}</Text> : null}
        {action ? <TextLink {...action} /> : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  // With the gap of the screen this makes 24 above a section.
  section: { gap: space.md, paddingTop: space.sm },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: space.xs,
    minHeight: touchTarget,
    minWidth: touchTarget,
    marginVertical: -space.sm,
  },
});
