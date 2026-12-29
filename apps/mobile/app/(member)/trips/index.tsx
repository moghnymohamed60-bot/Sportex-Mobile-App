import type { Trip } from '@sportex/shared';
import { Badge, MessageState, PhotoCard, Text, space } from '@sportex/ui';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { useClubTime } from '../../../src/lib/club-time';
import { photoOf } from '../../../src/lib/photo';
import { queries } from '../../../src/lib/queries';
import { money } from '../../../src/lib/format';
import { dots } from '../../../src/lib/text';
import { seatsText, tripDays, tripLength } from '../../../src/member/trips';
import { QueryView, Screen } from '../../../src/ui/Screen';

export default function Trips() {
  const { t } = useTranslation();
  const club = useClubTime();
  const trips = useQuery(queries.trips);
  return (
    <Screen title={t('trips.title')} onRefresh={trips.refetch}>
      <QueryView query={trips} shape="photos">
        {({ items }) => {
          if (!items.length) {
            return (
              <MessageState icon="bus" title={t('trips.empty')} message={t('trips.emptyText')} />
            );
          }
          const months = [...new Set(items.map((trip) => club.dayOf(trip.startsAt).slice(0, 7)))];
          return (
            <View style={{ gap: space.lg }}>
              <Text color="steel">
                {months.length === 1
                  ? t('trips.month', { month: club.month(`${months[0]}-01`, 'long') })
                  : t('trips.ahead')}
              </Text>
              {items.map((trip) => (
                <TripCard key={trip.id} trip={trip} />
              ))}
            </View>
          );
        }}
      </QueryView>
    </Screen>
  );
}

function TripCard({ trip }: { trip: Trip }) {
  const { t } = useTranslation();
  const club = useClubTime();
  const when = dots(tripDays(trip, club), t('trips.days', { count: tripLength(trip, club) }));
  const price = money(trip.pricePiastres, t);
  const seats = seatsText(trip.seatsLeft, t);
  return (
    <PhotoCard
      photo={photoOf(trip)}
      label={[
        trip.title,
        when,
        `${price} ${t('trips.person')}`,
        seats,
        trip.going && t('trips.going'),
      ]
        .filter(Boolean)
        .join(', ')}
      onPress={() => router.push({ pathname: '/trips/[tripId]', params: { tripId: trip.id } })}
    >
      <Text variant="cardTitle">{trip.title}</Text>
      <Text variant="caption" color="steel">
        {when}
      </Text>
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Text variant="cardTitle" color="ink">
            {price}
          </Text>
          <Text variant="caption" color="steel">
            {t('trips.person')}
          </Text>
        </View>
        <Badge label={seats} tone={trip.seatsLeft ? 'success' : 'danger'} />
        {trip.going ? <Badge label={t('trips.going')} /> : null}
      </View>
    </PhotoCard>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: space.sm,
    paddingTop: space.sm,
  },
});
