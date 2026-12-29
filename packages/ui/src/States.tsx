import { StyleSheet, View } from 'react-native';
import { Button } from './Button';
import { Card } from './Card';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';
import { colors, radius, space } from './tokens';

/** What the content will look like: rows, cards with a photo, or one item with its details. */
export type SkeletonShape = 'list' | 'photos' | 'detail';

function Bone({ width = '100%', height = 12 }: { width?: `${number}%` | number; height?: number }) {
  return <View style={[styles.bone, { width, height }]} />;
}

const Lines = () => (
  <View style={styles.lines}>
    <Bone width="60%" height={16} />
    <Bone width="85%" />
  </View>
);

/** Grey shapes in the place of the content. They keep still. */
export function LoadingState({ label, shape = 'list' }: { label: string; shape?: SkeletonShape }) {
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      style={styles.skeleton}
    >
      {shape === 'list' ? (
        [0, 1].map((card) => (
          <Card key={card} style={styles.rows}>
            {[0, 1, 2].map((row) => (
              <View key={row} style={styles.row}>
                <View style={styles.tile} />
                <Lines />
              </View>
            ))}
          </Card>
        ))
      ) : shape === 'photos' ? (
        [0, 1, 2].map((card) => (
          <Card key={card} style={styles.photoCard}>
            <View style={[styles.photo, { aspectRatio: 16 / 9 }]} />
            <View style={styles.photoText}>
              <Lines />
            </View>
          </Card>
        ))
      ) : (
        <>
          <View style={[styles.photo, styles.header]} />
          <Card style={styles.rows}>
            <Lines />
            <Lines />
            <Lines />
          </Card>
        </>
      )}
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
        <Icon name={icon} size={28} color={colors.navy} />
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
  skeleton: { gap: space.lg },
  rows: { gap: space.xl },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  tile: { width: 40, height: 40, borderRadius: radius.md, backgroundColor: colors.greyTint },
  lines: { flexGrow: 1, flexShrink: 1, gap: space.sm },
  bone: { borderRadius: radius.sm, backgroundColor: colors.greyTint },
  photoCard: { padding: 0, overflow: 'hidden' },
  photo: { backgroundColor: colors.greyTint },
  photoText: { flexDirection: 'row', padding: space.lg },
  header: { aspectRatio: 4 / 3, borderRadius: radius.lg },
  state: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    padding: space.xxxl,
  },
  icon: {
    width: 64,
    height: 64,
    marginBottom: space.sm,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.greyTint,
  },
  center: { textAlign: 'center' },
  action: { minWidth: 160, marginTop: space.md },
});
