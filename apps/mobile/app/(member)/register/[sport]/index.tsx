import { outsideAgeGroup, type SportTeam, type SportTeams } from '@sportex/shared';
import { MessageState, Photo, Text, colors, radius, shadows, space } from '@sportex/ui';
import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { photoOf } from '../../../../src/lib/photo';
import { queries } from '../../../../src/lib/queries';
import { dots } from '../../../../src/lib/text';
import { QueryView, Screen } from '../../../../src/ui/Screen';

const kinds = ['ACADEMY', 'TEAM', 'PROGRAMME'] as const;

export default function Teams() {
  const { sport: id = '' } = useLocalSearchParams<{ sport: string }>();
  const { t } = useTranslation();
  const query = useQuery(queries.sportTeams(id));
  return (
    <Screen
      title={
        query.data ? t('register.teams', { sport: query.data.sport.name }) : t('register.title')
      }
      onRefresh={query.refetch}
    >
      <QueryView query={query} shape="detail">
        {(data) =>
          data.teams.length ? (
            <>
              <Photo ratio="header" {...photoOf(data.sport)} style={{ borderRadius: radius.lg }} />
              {kinds.map((kind) => (
                <Group key={kind} kind={kind} data={data} />
              ))}
            </>
          ) : (
            <MessageState
              icon="users"
              title={t('register.noTeams')}
              message={t('register.noTeamsText')}
            />
          )
        }
      </QueryView>
    </Screen>
  );
}

function Group({ kind, data }: { kind: (typeof kinds)[number]; data: SportTeams }) {
  const { t } = useTranslation();
  const teams = data.teams.filter((team) => team.kind === kind);
  const [first, last] = [teams[0], teams.at(-1)];
  if (!first || !last) return null;
  const title = {
    ACADEMY: dots(
      t('register.academies'),
      first.bornTo && last.bornFrom
        ? t('register.ages', { from: data.year - first.bornTo, to: data.year - last.bornFrom })
        : null,
    ),
    TEAM: dots(
      t('register.ageTeams'),
      first === last ? first.name : t('register.range', { first: first.name, last: last.name }),
    ),
    PROGRAMME: t('register.programmes'),
  }[kind];
  return (
    <View style={{ gap: space.md, paddingTop: space.sm }}>
      <Text variant="cardTitle" accessibilityRole="header">
        {title}
      </Text>
      <View style={styles.grid}>
        {teams.map((team) => (
          <Tile key={team.id} team={team} data={data} />
        ))}
        {/* Keeps a last single tile as wide as the others. */}
        {teams.length % 2 ? <View style={styles.space} /> : null}
      </View>
    </View>
  );
}

function Tile({ team, data }: { team: SportTeam; data: SportTeams }) {
  const { t } = useTranslation();
  const { bornFrom, bornTo } = team;
  const yours = bornFrom !== null && !outsideAgeGroup(team, `${data.birthYear}`);
  const born =
    bornFrom === null || bornTo === null
      ? t('register.anyAge')
      : bornFrom === bornTo
        ? t('register.bornIn', { year: bornFrom })
        : t('register.bornBetween', { from: bornFrom, to: bornTo });
  const text = dots(born, yours && t('register.yourAge'));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${team.name}, ${text}`}
      onPress={() =>
        router.push({
          pathname: '/register/[sport]/[team]',
          params: { sport: data.sport.id, team: team.id },
        })
      }
      style={({ pressed }) => [
        styles.tile,
        yours && { backgroundColor: colors.tint },
        pressed && { backgroundColor: colors.greyTint, transform: [{ scale: 0.98 }] },
      ]}
    >
      <Text variant="cardTitle">{team.name}</Text>
      <Text variant="caption" color={yours ? 'ink' : 'steel'}>
        {text}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  space: { flexBasis: '45%', flexGrow: 1 },
  tile: {
    flexBasis: '45%',
    flexGrow: 1,
    gap: space.xs,
    minHeight: 80,
    justifyContent: 'center',
    padding: space.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    boxShadow: shadows.card,
  },
});
