import type { Trip } from '@sportex/shared';
import { Badge, MessageState, Text, colors, fonts, radius, shadows } from '@sportex/ui';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { useClubTime } from '../../../src/lib/club-time';
import { queries } from '../../../src/lib/queries';
import { dots, money } from '../../../src/lib/text';
import { seatsText, tripDays, tripLength, TripPhoto } from '../../../src/member/trips';
import { QueryView, Screen } from '../../../src/ui/Screen';

export default function Trips() {
  const { t } = useTranslation();
  const club = useClubTime();
  const trips = useQuery(queries.trips);
  return (
    <Screen title={t('trips.title')} onRefresh={trips.refetch}>
      <QueryView query={trips}>
        {({ items }) => {
          if (!items.length) {
            return (
              <MessageState icon="bus" title={t('trips.empty')} message={t('trips.emptyText')} />
            );
          }
          const months = [...new Set(items.map((trip) => club.dayOf(trip.startsAt).slice(0, 7)))];
          return (
            <View style={{ gap: 10 }}>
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
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[
        trip.title,
        when,
        `${price} ${t('trips.person')}`,
        seats,
        trip.going && t('trips.going'),
      ]
        .filter(Boolean)
        .join(', ')}
      onPress={() => router.push({ pathname: '/trips/[tripId]', params: { tripId: trip.id } })}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.7 }]}
    >
      <TripPhoto url={trip.photoUrl} height={133} />
      <Text variant="cardTitle" style={{ fontSize: 16 }}>
        {trip.title}
      </Text>
      <Text variant="caption" color="steel">
        {when}
      </Text>
      <View style={styles.row}>
        <View>
          <Text variant="cardTitle" color="ink" style={{ fontFamily: fonts.semiBold }}>
            {price}
          </Text>
          <Text variant="caption" color="steel">
            {t('trips.person')}
          </Text>
        </View>
        <Badge label={seats} tone={trip.seatsLeft ? 'success' : 'danger'} />
        {trip.going ? <Badge label={t('trips.going')} /> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 8,
    padding: 13,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    boxShadow: shadows.card,
  },
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 16 },
});
