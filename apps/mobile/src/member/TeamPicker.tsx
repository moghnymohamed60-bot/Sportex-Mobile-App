import type { TeamRef } from '@sportex/shared';
import { FilterChip, space } from '@sportex/ui';
import { View } from 'react-native';

/** Shown only to members who play in more than one team. */
export function TeamPicker({
  teams,
  selected,
  onSelect,
}: {
  teams: TeamRef[];
  selected: string;
  onSelect: (id: string) => void;
}) {
  if (teams.length < 2) return null;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
      {teams.map((team) => (
        <FilterChip
          key={team.id}
          label={team.name}
          selected={team.id === selected}
          onPress={() => onSelect(team.id)}
        />
      ))}
    </View>
  );
}
