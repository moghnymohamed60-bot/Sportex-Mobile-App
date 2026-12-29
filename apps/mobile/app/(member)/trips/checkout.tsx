import type { TripBooking } from '@sportex/shared';
import { ActionBar, Button, MessageState, Text, colors, space, radius } from '@sportex/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { randomUUID } from 'expo-crypto';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { api } from '../../../src/auth/session';
import { checkoutPage } from '../../../src/lib/checkout-page';
import { useClubTime } from '../../../src/lib/club-time';
import { errorMessage } from '../../../src/lib/error-message';
import { queries } from '../../../src/lib/queries';
import { money } from '../../../src/lib/format';
import { tripDays, TripSummary } from '../../../src/member/trips';
import type { PayMethod } from '../../../src/ui/MethodPicker';
import { PaymentFailed } from '../../../src/ui/PaymentFailed';
import { QueryView, Screen } from '../../../src/ui/Screen';

const toTrip = (tripId: string) =>
  router.dismissTo({ pathname: '/trips/[tripId]', params: { tripId } });

/** Holds the seats of `trip`, which is the booking, until they are paid. */
export default function TripCheckout() {
  const { trip: id = '' } = useLocalSearchParams<{ trip: string }>();
  const { t } = useTranslation();
  const booking = useQuery({
    ...queries.tripBooking(id),
    enabled: !!id,
    // The provider tells the server when the payment is done.
    refetchInterval: ({ state }) => (state.data?.status === 'PENDING_PAYMENT' ? 2500 : false),
    staleTime: 0,
  });
  const { data } = booking;
  if (data?.status === 'CONFIRMED') {
    return <Redirect href={{ pathname: '/trips/done', params: { trip: id } }} />;
  }
  if (data?.status === 'CANCELLED') {
    return <Redirect href={{ pathname: '/trips/booking/[id]', params: { id } }} />;
  }
  if (data?.status === 'PENDING_PAYMENT') return <Held booking={data} />;
  return (
    <Screen title={t('tripBook.title')}>
      {data ? (
        <MessageState
          icon="clock"
          title={t('tripBook.expired.title')}
          message={t('tripBook.expired.text')}
          action={{ label: t('tripBook.expired.action'), onPress: () => toTrip(data.trip.id) }}
        />
      ) : id ? (
        <QueryView query={booking}>{() => null}</QueryView>
      ) : (
        <MessageState
          icon="bus"
          title={t('tripBook.missing.title')}
          message={t('tripBook.missing.text')}
          action={{ label: t('trips.title'), onPress: () => router.replace('/trips') }}
        />
      )}
    </Screen>
  );
}

function Held({ booking }: { booking: TripBooking }) {
  const { t } = useTranslation();
  const club = useClubTime();
  const client = useQueryClient();
  const { trip, payment, passengers } = booking;
  const [method, setMethod] = useState<PayMethod>(payment?.method === 'WALLET' ? 'WALLET' : 'CARD');
  const attempt = useRef({ method: '', key: '' });
  const pay = useMutation({
    mutationFn: async () => {
      const again = payment?.status === 'PENDING' && payment.method === method;
      if (again && payment.checkoutUrl) return booking;
      if (attempt.current.method !== method) attempt.current = { method, key: randomUUID() };
      const { returnTo } = checkoutPage;
      return api.tripBookings.pay(booking.id, { method, returnTo }, attempt.current.key);
    },
    onSuccess: async (held) => {
      attempt.current = { method: '', key: '' };
      const { queryKey } = queries.tripBooking(held.id);
      client.setQueryData(queryKey, held);
      const url = held.payment?.checkoutUrl;
      if (!url) return;
      await checkoutPage.open(url);
      await client.invalidateQueries({ queryKey });
    },
  });
  const cancel = useMutation({
    mutationFn: () => api.tripBookings.cancel(booking.id),
    onSuccess: async () => {
      toTrip(trip.id);
      await client.invalidateQueries({ queryKey: queries.trips.queryKey });
    },
  });
  const busy = pay.isPending || cancel.isPending;
  const failure = payment?.status === 'FAILED' ? payment.failure : null;
  const reason = failure === 'CARD_INVALID' ? 'card' : 'failed';
  const waiting = payment?.status === 'PENDING';
  const error = pay.error ?? cancel.error;
  return (
    <Screen
      title={t('tripBook.title')}
      subtitle={`${tripDays(trip, club)} · ${trip.city}`}
      onBack={() => cancel.mutate()}
      footer={
        <ActionBar>
          {error ? (
            <Text variant="caption" color="red" accessibilityRole="alert">
              {errorMessage(error, t)}
            </Text>
          ) : null}
          <Button
            title={
              waiting
                ? t('checkout.again')
                : t('tripBook.confirm', { price: money(booking.totalPiastres, t) })
            }
            loading={busy}
            onPress={() => pay.mutate()}
          />
        </ActionBar>
      }
    >
      {waiting ? (
        <View style={styles.waiting} accessibilityLiveRegion="polite">
          <Text variant="caption" color="amber">
            {t('tripBook.waiting')}
          </Text>
        </View>
      ) : null}
      <TripSummary trip={trip} count={passengers.length} method={method} onMethod={setMethod}>
        <View>
          {passengers.map(({ memberNo, name }) => (
            <Text key={memberNo} variant="caption">
              {t('tripBooked.person', { name, memberNo })}
            </Text>
          ))}
        </View>
      </TripSummary>
      <PaymentFailed
        visible={failure !== null && !busy}
        title={t(`tripBook.${reason}.title`)}
        text={t(`tripBook.${reason}.text`)}
        retry={{ label: t(`tripBook.${reason}.retry`), onPress: () => pay.mutate() }}
        leave={{ label: t(`tripBook.${reason}.leave`), onPress: () => cancel.mutate() }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  waiting: { borderRadius: radius.md, padding: space.lg, backgroundColor: colors.amberTint },
});
