import {
  Avatar,
  FilterChip,
  ListPanel,
  ListRow,
  MessageState,
  SearchField,
  space,
} from '@sportex/ui';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { PlayerStatus } from '../../../../src/coach/PlayerStatus';
import { CoachTeams, NoTeam, useCoachTeam } from '../../../../src/coach/team';
import { queries } from '../../../../src/lib/queries';
import { dots, initials } from '../../../../src/lib/text';
import { QueryView, Screen } from '../../../../src/ui/Screen';

const filters = ['ALL', 'CLEARED', 'MEDICAL_HOLD'] as const;

export default function Players() {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<(typeof filters)[number]>('ALL');
  const roster = useQuery({
    ...queries.coach.players(useCoachTeam()),
    placeholderData: keepPreviousData,
  });
  const data = roster.data;
  return (
    <Screen
      kind="tab"
      title={t('coach.roster.title')}
      subtitle={
        data?.team
          ? dots(data.team.name, t('coach.players', { count: data.players.length }))
          : undefined
      }
      onRefresh={roster.refetch}
    >
      <QueryView query={roster}>
        {({ teams, team, players }) => {
          if (!team) return <NoTeam />;
          const wanted = search.trim().toLowerCase().replace(/^#/, '');
          const inFilter = (kind: typeof filter) =>
            players.filter((player) => kind === 'ALL' || player.status === kind);
          const shown = inFilter(filter).filter(
            (player) =>
              player.name.toLowerCase().includes(wanted) || `${player.shirtNo}` === wanted,
          );
          return (
            <>
              <CoachTeams teams={teams} team={team} />
              <View style={{ gap: space.md }}>
                <SearchField
                  placeholder={t('coach.roster.search')}
                  value={search}
                  onChangeText={setSearch}
                />
                <View style={{ flexDirection: 'row', gap: space.sm }}>
                  {filters.map((kind) => (
                    <FilterChip
                      key={kind}
                      label={t(`coach.roster.${kind}`, { count: inFilter(kind).length })}
                      selected={kind === filter}
                      onPress={() => setFilter(kind)}
                    />
                  ))}
                </View>
                {shown.length ? (
                  <ListPanel>
                    {shown.map((player) => (
                      <ListRow
                        key={player.id}
                        leading={<Avatar initials={initials(player.name)} />}
                        title={player.name}
                        subtitle={dots(
                          player.shirtNo !== null && `#${player.shirtNo}`,
                          player.position,
                        )}
                        {...(player.status === 'MEDICAL_HOLD'
                          ? {
                              trailing: <PlayerStatus status={player.status} />,
                              trailingLabel: t('coach.status.MEDICAL_HOLD'),
                            }
                          : player.attendancePercent !== null && {
                              value: `${player.attendancePercent}%`,
                              valueLabel: t('coach.roster.rate'),
                            })}
                        onPress={() =>
                          router.push({
                            pathname: '/coach/players/[playerId]',
                            params: { playerId: player.id },
                          })
                        }
                      />
                    ))}
                  </ListPanel>
                ) : (
                  <MessageState
                    icon="users"
                    title={t('coach.roster.none')}
                    message={t('coach.roster.noneText')}
                  />
                )}
              </View>
            </>
          );
        }}
      </QueryView>
    </Screen>
  );
}
