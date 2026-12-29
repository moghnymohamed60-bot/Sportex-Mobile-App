import type { Court, OpenGame } from '@sportex/shared';
import { Button, Card, FilterChip, MessageState, Text, fonts } from '@sportex/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { api } from '../../../src/auth/session';
import { useClubTime } from '../../../src/lib/club-time';
import { errorMessage } from '../../../src/lib/error-message';
import { queries } from '../../../src/lib/queries';
import { dots, money } from '../../../src/lib/text';
import { CourtPhoto } from '../../../src/member/CourtPhoto';
import { QueryView, Screen } from '../../../src/ui/Screen';
import { Section } from '../../../src/ui/Section';

export default function BookFacilities() {
  const { t } = useTranslation();
  const courts = useQuery(queries.courts);
  const [sport, setSport] = useState<string | null>(null);
  return (
    <Screen title={t('book.title')} onRefresh={courts.refetch}>
      <QueryView query={courts}>
        {(data) => {
          if (!data.courts.length) {
            return (
              <MessageState icon="court" title={t('book.empty')} message={t('book.emptyText')} />
            );
          }
          const sports = [...new Set(data.courts.map((court) => court.sport))];
          return (
            <>
              <View style={styles.filters}>
                {[null, ...sports].map((one) => (
                  <FilterChip
                    key={one}
                    shape="pill"
                    label={one ?? t('book.all')}
                    selected={sport === one}
                    onPress={() => setSport(one)}
                  />
                ))}
              </View>
              <View style={{ gap: 10 }}>
                {data.courts
                  .filter((court) => !sport || court.sport === sport)
                  .map((court) => (
                    <CourtCard key={court.id} court={court} />
                  ))}
              </View>
              {data.openGames.length ? (
                <Section
                  size="heading"
                  title={t('book.openGames')}
                  subtitle={t('book.openGamesText')}
                >
                  <View style={{ gap: 10 }}>
                    {data.openGames.map((game) => (
                      <GameCard key={game.bookingId} game={game} />
                    ))}
                  </View>
                </Section>
              ) : null}
            </>
          );
        }}
      </QueryView>
    </Screen>
  );
}

function CourtCard({ court }: { court: Court }) {
  const { t } = useTranslation();
  const price = t('book.perHour', { price: money(court.pricePiastres, t) });
  return (
    <Card style={{ gap: 10 }}>
      <CourtPhoto url={court.photoUrl} height={71} />
      <Text variant="cardTitle" accessibilityRole="header">
        {court.name}
      </Text>
      <Text variant="caption" color="steel">
        {court.surface}
      </Text>
      <View style={styles.row}>
        <Text variant="caption" color="ink" style={styles.price}>
          {dots(t('book.players', { count: court.players }), price)}
        </Text>
        <Button
          title={t('book.viewTimes')}
          label={t('book.viewTimesOf', { court: court.name })}
          size="small"
          style={{ minWidth: 128 }}
          onPress={() => router.push({ pathname: '/book/[court]', params: { court: court.id } })}
        />
      </View>
    </Card>
  );
}

/** Figma has only the switch that offers the places, so this card reuses the court card. */
function GameCard({ game }: { game: OpenGame }) {
  const { t } = useTranslation();
  const club = useClubTime();
  const client = useQueryClient();
  const change = useMutation({
    mutationFn: () =>
      game.joined ? api.bookings.leave(game.bookingId) : api.bookings.join(game.bookingId),
    onSettled: () => client.invalidateQueries({ queryKey: queries.courts.queryKey }),
  });
  const when = dots(club.dayLabel(club.dayOf(game.hours[0] ?? '')), club.hourRanges(game.hours));
  const open = { pathname: '/bookings/[id]', params: { id: game.bookingId } } as const;
  const action = game.joined ? 'leave' : 'join';
  return (
    <Card style={{ gap: 6 }}>
      <View style={styles.row}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="row">{game.courtName}</Text>
          <Text variant="caption" color="steel">
            {when}
          </Text>
          <Text variant="caption" color="steel">
            {dots(
              game.mine ? t('book.yours') : t('book.host', { name: game.host }),
              game.spotsLeft ? t('book.spots', { count: game.spotsLeft }) : t('book.full'),
            )}
          </Text>
        </View>
        {game.mine ? (
          <Button
            title={t('booked.manage')}
            size="small"
            variant="secondary"
            onPress={() => router.push(open)}
          />
        ) : (
          <Button
            title={t(`book.${action}`)}
            label={t(`book.${action}Of`, { court: game.courtName, when })}
            size="small"
            variant={game.joined ? 'secondary' : 'primary'}
            loading={change.isPending}
            onPress={() => change.mutate()}
          />
        )}
      </View>
      {change.error ? (
        <Text variant="caption" color="red" accessibilityRole="alert">
          {errorMessage(change.error, t)}
        </Text>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  price: { flex: 1, fontFamily: fonts.semiBold },
});
