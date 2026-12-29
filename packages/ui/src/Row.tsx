import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';
import { colors, fonts, touchTarget } from './tokens';

export interface AvatarProps {
  initials: string;
  size?: 40 | 56;
  /** Lime ring used on the profile card. */
  ring?: boolean;
}

export function Avatar({ initials, size = 40, ring = false }: AvatarProps) {
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={[
        styles.avatar,
        { width: size, height: size, borderRadius: size / 2 },
        ring && { borderWidth: 3, borderColor: colors.lime },
      ]}
    >
      <Text variant="chip" color="ink" style={{ fontSize: size === 40 ? 13 : 18 }}>
        {initials}
      </Text>
    </View>
  );
}

export function IconTile({ name }: { name: IconName }) {
  return (
    <View style={styles.tile}>
      <Icon name={name} size={20} color={colors.ink} />
    </View>
  );
}

export interface ListRowProps {
  title: string;
  subtitle?: string;
  leading?: ReactNode;
  /** Value at the end of the row, such as an attendance rate. */
  value?: string;
  valueLabel?: string;
  trailing?: ReactNode;
  divider?: boolean;
  /** Makes the row a button and adds the chevron. */
  onPress?: () => void;
}

export function ListRow({
  title,
  subtitle,
  leading,
  value,
  valueLabel,
  trailing,
  divider = false,
  onPress,
}: ListRowProps) {
  const content = (
    <>
      {leading}
      <View style={styles.fill}>
        <Text variant="row">{title}</Text>
        {subtitle ? (
          <Text variant="caption" color="steel">
            {subtitle}
          </Text>
        ) : null}
      </View>
      {value ? (
        <View style={styles.value}>
          <Text variant="row" style={{ fontFamily: fonts.bold }}>
            {value}
          </Text>
          {valueLabel ? (
            <Text variant="caption" color="steel" style={{ fontSize: 11 }}>
              {valueLabel}
            </Text>
          ) : null}
        </View>
      ) : null}
      {trailing}
      {onPress ? <Icon name="chevron" /> : null}
    </>
  );
  const rowStyle = [styles.row, divider && styles.divider];
  if (!onPress) return <View style={rowStyle}>{content}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[title, subtitle, value && `${valueLabel ?? ''} ${value}`.trim()]
        .filter(Boolean)
        .join(', ')}
      onPress={onPress}
      style={({ pressed }) => [rowStyle, pressed && { opacity: 0.6 }]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  avatar: { backgroundColor: colors.tint, alignItems: 'center', justifyContent: 'center' },
  tile: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.tint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: touchTarget,
    paddingVertical: 10,
  },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.hairline },
  fill: { flex: 1 },
  value: { alignItems: 'flex-end' },
});
