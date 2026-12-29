import type { TripBooking } from '@sportex/shared';
import { Badge, Button, Card, ConfirmSheet, Photo, Text, radius, space } from '@sportex/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { api } from '../../../../src/auth/session';
import { useClubTime } from '../../../../src/lib/club-time';
import { errorMessage } from '../../../../src/lib/error-message';
import { photoOf } from '../../../../src/lib/photo';
import { confirmed } from '../../../../src/lib/feedback';
import { queries } from '../../../../src/lib/queries';
import { money } from '../../../../src/lib/format';
import { tripDays } from '../../../../src/member/trips';
import { Fact } from '../../../../src/ui/Fact';
import { QueryView, Screen } from '../../../../src/ui/Screen';

const tones = {
  PENDING_PAYMENT: 'warning',
  CONFIRMED: 'info',
  CANCELLED: 'danger',
  EXPIRED: 'danger',
} as const;

/** An addition to Figma, which has no screen for a trip that is already booked. */
export default function BookedTrip() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const booking = useQuery(queries.tripBooking(id));
  const cancelled = booking.data?.status === 'CANCELLED';
  return (
    <Screen
      title={t(cancelled ? 'tripBooked.cancelledTitle' : 'tripBooked.manage')}
      onRefresh={booking.refetch}
    >
      <QueryView query={booking}>{(data) => <Booked booking={data} />}</QueryView>
    </Screen>
  );
}

function Booked({ booking }: { booking: TripBooking }) {
  const { t } = useTranslation();
  const club = useClubTime();
  const client = useQueryClient();
  const [asking, setAsking] = useState(false);
  const cancel = useMutation({
    mutationFn: () => api.tripBookings.cancel(booking.id),
    onSuccess: async (saved) => {
      setAsking(false);
      confirmed();
      client.setQueryData(queries.tripBooking(booking.id).queryKey, saved);
      await client.invalidateQueries();
    },
  });
  const { status, trip, refund } = booking;
  const price = money(booking.totalPiastres, t);
  const paid = booking.payment?.status === 'SUCCEEDED';
  const outcome =
    status === 'EXPIRED' && !refund
      ? t('tripBooked.expired')
      : refund
        ? t('tripBooked.refund', { price: money(refund.amountPiastres, t) })
        : status === 'CANCELLED' && paid
          ? t('tripBooked.noRefund', { price })
          : null;
  return (
    <Card style={{ gap: space.md }}>
      <Photo {...photoOf(trip)} style={{ borderRadius: radius.md }} />
      <Badge label={t(`tripBooked.status.${status}`)} tone={tones[status]} />
      <View>
        <Text variant="title" accessibilityRole="header">
          {trip.title}
        </Text>
        <Text variant="caption" color="steel">
          {t('tripBooked.reference', { reference: booking.reference })}
        </Text>
      </View>
      <View style={{ gap: space.md }}>
        <Fact label={t('trips.date')} value={tripDays(trip, club)} />
        <Fact label={t('trips.departure')} value={club.time(trip.startsAt)} />
        <Fact label={t('trips.meeting')} value={trip.meetingPoint} />
        {booking.passengers.map(({ memberNo, name }) => (
          <Fact key={memberNo} label={name} value={t('renew.id', { memberNo })} />
        ))}
        <Fact label={t('tripBook.total')} value={price} />
      </View>
      {outcome ? <Text>{outcome}</Text> : null}
      {status === 'PENDING_PAYMENT' ? (
        <Button
          title={t('tripBooked.finish')}
          onPress={() => router.push({ pathname: '/trips/checkout', params: { trip: booking.id } })}
        />
      ) : null}
      <View style={styles.actions}>
        {booking.canCancel ? (
          <Button
            title={t('tripBooked.cancel')}
            variant="danger"
            style={styles.action}
            onPress={() => setAsking(true)}
          />
        ) : null}
        <Button
          title={t('tripBooked.details')}
          variant="secondary"
          style={styles.action}
          onPress={() =>
            router.dismissTo({ pathname: '/trips/[tripId]', params: { tripId: trip.id } })
          }
        />
      </View>
      <ConfirmSheet
        visible={asking}
        title={t('tripBooked.sheet')}
        message={
          !paid
            ? t('tripBooked.unpaid')
            : booking.refundPiastres
              ? t('tripBooked.refundAll', { price: money(booking.refundPiastres, t) })
              : t('tripBooked.refundNone', { price })
        }
        closeLabel={t('common.close')}
        keepLabel={t('tripBooked.keep')}
        confirmLabel={t('tripBooked.cancel')}
        loading={cancel.isPending}
        onKeep={() => {
          cancel.reset();
          setAsking(false);
        }}
        onConfirm={() => cancel.mutate()}
      >
        {cancel.error ? (
          <Text variant="caption" color="red" accessibilityRole="alert">
            {errorMessage(cancel.error, t)}
          </Text>
        ) : null}
      </ConfirmSheet>
    </Card>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: space.md },
  action: { flex: 1, paddingHorizontal: space.sm },
});
