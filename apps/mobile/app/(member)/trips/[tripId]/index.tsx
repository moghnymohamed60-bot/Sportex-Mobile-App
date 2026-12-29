import { tripRefundable, type TripDetails } from '@sportex/shared';
import {
  Badge,
  Button,
  Card,
  Icon,
  Photo,
  Text,
  colors,
  radius,
  space,
  type IconName,
} from '@sportex/ui';
import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { useClubTime } from '../../../../src/lib/club-time';
import { photoOf } from '../../../../src/lib/photo';
import { queries } from '../../../../src/lib/queries';
import { money } from '../../../../src/lib/format';
import { dots } from '../../../../src/lib/text';
import { seatsText, tripDays, tripLength } from '../../../../src/member/trips';
import { QueryView, Screen } from '../../../../src/ui/Screen';

export default function TripRoute() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const { t } = useTranslation();
  const trip = useQuery(queries.trip(tripId));
  return (
    <Screen title={trip.data?.title ?? t('trips.title')} onRefresh={trip.refetch}>
      <QueryView query={trip} shape="detail">
        {(data) => <Details trip={data} />}
      </QueryView>
    </Screen>
  );
}

function Details({ trip }: { trip: TripDetails }) {
  const { t } = useTranslation();
  const club = useClubTime();
  const days = tripDays(trip, club);
  const count = tripLength(trip, club);
  const length = t('trips.days', { count });
  const end = club.time(trip.endsAt);
  const facts: [IconName, string, string][] = [
    ['calendar', 'date', days],
    ['clock', 'departure', club.time(trip.startsAt)],
    ['return', 'return', count > 1 ? `${club.weekday(club.dayOf(trip.endsAt))} ${end}` : end],
    ['pin', 'meeting', trip.meetingPoint],
  ];
  const { bookingId } = trip;
  const left = trip.startsAt <= trip.now;
  const early = tripRefundable({ startsAt: new Date(trip.startsAt), now: new Date(trip.now) });
  return (
    <View style={{ gap: space.lg }}>
      <Text color="steel">{dots(days, length)}</Text>
      <Photo ratio="header" {...photoOf(trip)} style={{ borderRadius: radius.lg }} />
      <Card style={{ gap: space.lg }}>
        <View style={{ gap: space.xs }}>
          <Text variant="cardTitle" accessibilityRole="header">
            {t('trips.about')}
          </Text>
          <Text color="steel">{trip.summary}</Text>
        </View>
        <View style={styles.grid}>
          {facts.map(([icon, key, value]) => (
            <View key={key} accessible style={[styles.cell, styles.fact]}>
              <Icon name={icon} color={colors.ink} />
              <View style={{ flex: 1 }}>
                <Text variant="caption" color="steel">
                  {t(`trips.${key}`)}
                </Text>
                <Text variant="label">{value}</Text>
              </View>
            </View>
          ))}
        </View>
        <Text variant="cardTitle" accessibilityRole="header">
          {t('trips.included')}
        </Text>
        <View style={styles.grid}>
          {trip.included.map((item) => (
            <View key={item} style={[styles.cell, styles.fact]}>
              <Icon name="check" color={colors.ink} />
              <Text style={{ flex: 1 }}>{item}</Text>
            </View>
          ))}
        </View>
      </Card>
      <Card style={{ gap: space.md }}>
        <Text variant="caption" color="steel">
          {t('trips.price')}
        </Text>
        <Text variant="display" color="ink">
          {money(trip.pricePiastres, t)}
        </Text>
        <View style={styles.chips}>
          <Badge
            label={seatsText(trip.seatsLeft, t)}
            tone={trip.seatsLeft ? 'success' : 'danger'}
          />
          {trip.going ? <Badge label={t('trips.going')} /> : null}
        </View>
        <Text variant="caption" color="steel">
          {dots(length, days)}
        </Text>
        <View style={styles.note}>
          <Text variant="label">{t('trips.friends')}</Text>
          <Text variant="caption" color="steel">
            {t('trips.friendsText')}
          </Text>
        </View>
        {bookingId ? (
          <Button
            title={t('trips.mine')}
            onPress={() =>
              router.push({ pathname: '/trips/booking/[id]', params: { id: bookingId } })
            }
          />
        ) : null}
        {left ? null : (
          <Button
            title={t(bookingId || trip.going ? 'trips.more' : 'trips.book')}
            variant={bookingId ? 'secondary' : 'primary'}
            disabled={!trip.seatsLeft}
            onPress={() =>
              router.push({ pathname: '/trips/[tripId]/book', params: { tripId: trip.id } })
            }
          />
        )}
        <Text variant="caption" color="steel" style={{ textAlign: 'center' }}>
          {t(left ? 'trips.left' : early ? 'trips.policy' : 'trips.policyLate')}
        </Text>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: space.lg },
  cell: { width: '50%', paddingEnd: space.sm },
  fact: { flexDirection: 'row', gap: space.sm },
  chips: { flexDirection: 'row', gap: space.sm },
  note: { gap: space.xs, padding: space.md, borderRadius: radius.md, backgroundColor: colors.tint },
});
