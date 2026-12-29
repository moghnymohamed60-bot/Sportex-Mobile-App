import { useState, type ReactNode } from 'react';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';
import { colors, radius, space, touchTarget } from './tokens';

export interface AvatarProps {
  initials: string;
  size?: number;
  /** `solid` is white on blue with a lime ring, for the member's own picture. */
  tone?: 'tint' | 'solid' | 'blue' | 'white' | 'lime' | 'red';
  /** A coloured line around it. `solid` has a lime one. */
  ring?: keyof typeof colors;
  photoUrl?: string | null;
}

const avatarTones = {
  tint: { bg: colors.tint, text: 'ink' },
  solid: { bg: colors.blue, text: 'white' },
  white: { bg: colors.white, text: 'ink' },
  blue: { bg: colors.blue, text: 'white' },
  lime: { bg: colors.limeTint, text: 'limeDark' },
  red: { bg: colors.redTint, text: 'red' },
} as const;

export function Avatar({ initials, size = 40, tone = 'tint', ring: line, photoUrl }: AvatarProps) {
  const [broken, setBroken] = useState<string>();
  const ring = tone === 'solid' || line ? (size > 60 ? 3 : 2) : 0;
  const inner = size - ring * 2;
  const { bg, text } = avatarTones[tone];
  return (
    <View
      aria-hidden
      style={[
        styles.avatar,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: bg },
        ring > 0 && { borderWidth: ring, borderColor: colors[line ?? 'lime'] },
      ]}
    >
      {photoUrl && broken !== photoUrl ? (
        <Image
          source={{ uri: photoUrl }}
          contentFit="cover"
          onError={() => setBroken(photoUrl)}
          style={{ width: inner, height: inner, borderRadius: inner / 2 }}
        />
      ) : (
        <Text
          variant={size > 60 ? 'title' : size > 44 ? 'cardTitle' : size > 36 ? 'row' : 'chip'}
          color={text}
        >
          {initials}
        </Text>
      )}
    </View>
  );
}

const tileTones = {
  blue: { bg: colors.tint, icon: colors.ink },
  lime: { bg: colors.limeTint, icon: colors.limeDark },
  grey: { bg: colors.greyTint, icon: colors.navy },
  red: { bg: colors.redTint, icon: colors.red },
  amber: { bg: colors.amberTint, icon: colors.amber },
  green: { bg: colors.greenTint, icon: colors.green },
  /** On a blue or navy card. */
  glass: { bg: 'rgba(255, 255, 255, 0.16)', icon: colors.white },
} as const;
export type Tone = keyof typeof tileTones;

export interface IconTileProps {
  name: IconName;
  tone?: Tone;
  size?: 40 | 64;
}

export function IconTile({ name, tone = 'blue', size = 40 }: IconTileProps) {
  return (
    <View
      style={[
        styles.tile,
        { width: size, height: size, backgroundColor: tileTones[tone].bg },
        size === 64 && { borderRadius: radius.lg },
      ]}
    >
      <Icon name={name} size={size === 64 ? 24 : 20} color={tileTones[tone].icon} />
    </View>
  );
}

export interface ListRowProps {
  title: string;
  /** Red text for an action that removes something. */
  danger?: boolean;
  subtitle?: string;
  leading?: ReactNode;
  /** Value at the end of the row, such as an attendance rate. */
  value?: string;
  valueLabel?: string;
  trailing?: ReactNode;
  /** What `trailing` says, for someone who hears the row. */
  trailingLabel?: string;
  divider?: boolean;
  /** Makes the row a button and adds the chevron. */
  onPress?: () => void;
}

export function ListRow({
  title,
  danger = false,
  subtitle,
  leading,
  value,
  valueLabel,
  trailing,
  trailingLabel,
  divider = false,
  onPress,
}: ListRowProps) {
  const content = (
    <>
      {leading}
      <View style={styles.fill}>
        <Text variant="label" color={danger ? 'red' : 'navy'}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" color="steel">
            {subtitle}
          </Text>
        ) : null}
      </View>
      {value ? (
        <View style={styles.value}>
          <Text variant="row">{value}</Text>
          {valueLabel ? (
            <Text variant="caption" color="steel">
              {valueLabel}
            </Text>
          ) : null}
        </View>
      ) : null}
      {trailing ? <View>{trailing}</View> : null}
      {onPress && !danger ? <Icon name="chevron" /> : null}
    </>
  );
  const rowStyle = [styles.row, divider && styles.divider];
  if (!onPress) return <View style={rowStyle}>{content}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[
        title,
        subtitle,
        value && `${valueLabel ?? ''} ${value}`.trim(),
        trailingLabel,
      ]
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
  avatar: { alignItems: 'center', justifyContent: 'center' },
  tile: {
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: touchTarget,
    paddingVertical: space.md,
  },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  fill: { flex: 1 },
  value: { alignItems: 'flex-end' },
});
