import type { SportList } from '@sportex/shared';
import { PhotoCard, Text, icons, type IconName } from '@sportex/ui';
import { View } from 'react-native';
import { photoOf } from '../lib/photo';

/** Icons carry the name of the sport. A sport that a club adds itself gets a ball. */
export const sportIcon = (slug: string): IconName => (slug in icons ? (slug as IconName) : 'ball');

export function SportTile(props: {
  sport: SportList['sports'][number];
  text: string;
  onPress: () => void;
}) {
  const { sport, text, onPress } = props;
  return (
    <View style={{ flexBasis: '45%', flexGrow: 1 }}>
      <PhotoCard photo={photoOf(sport)} label={`${sport.name}, ${text}`} onPress={onPress}>
        <Text variant="cardTitle">{sport.name}</Text>
        <Text variant="caption" color="steel">
          {text}
        </Text>
      </PhotoCard>
    </View>
  );
}
