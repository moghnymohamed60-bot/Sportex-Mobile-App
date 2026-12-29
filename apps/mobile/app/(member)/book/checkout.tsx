import type { Booking, Court } from '@sportex/shared';
import {
  ActionBar,
  BottomSheet,
  Button,
  Card,
  Icon,
  MessageState,
  Text,
  Toggle,
  colors,
  fonts,
  radius,
  touchTarget,
} from '@sportex/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { randomUUID } from 'expo-crypto';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { api } from '../../../src/auth/session';
import { checkoutPage } from '../../../src/lib/checkout-page';
import { useClubTime } from '../../../src/lib/club-time';
import { errorMessage } from '../../../src/lib/error-message';
import { queries } from '../../../src/lib/queries';
import { money } from '../../../src/lib/text';
import { goBack, QueryView, Screen } from '../../../src/ui/Screen';

type Method = 'CARD' | 'WALLET';

const toTimes = (court: string) =>
  router.dismissTo({ pathname: '/book/[court]', params: { court } });

/** First with a court and hours, then with the booking that holds them until it is paid. */
export default function CheckoutRoute() {
  const params = useLocalSearchParams<{ court?: string; hours?: string; booking?: string }>();
  const { t } = useTranslation();
  if (params.booking) return <HeldCheckout id={params.booking} />;
  if (params.court && params.hours) {
    return <NewCheckout courtId={params.court} hours={params.hours.split(',')} />;
  }
  return (
    <Screen title={t('checkout.title')}>
      <MessageState
        icon="court"
        title={t('checkout.missing.title')}
        message={t('checkout.missing.text')}
        action={{ label: t('book.title'), onPress: () => router.replace('/book') }}
      />
    </Screen>
  );
}

function NewCheckout({ courtId, hours }: { courtId: string; hours: string[] }) {
  const { t } = useTranslation();
  const times = useQuery(queries.courtTimes(courtId));
  const profile = useQuery(queries.profile);
  const both = {
    data: times.data && profile.data && { court: times.data.court, member: profile.data },
    error: times.error ?? profile.error,
    refetch: () => Promise.all([times.refetch(), profile.refetch()]),
  };
  if (both.data) {
    const { court, member } = both.data;
    return <Checkout court={court} hours={hours} bookedBy={member} />;
  }
  return (
    <Screen title={t('checkout.title')}>
      <QueryView query={both}>{() => null}</QueryView>
    </Screen>
  );
}

function HeldCheckout({ id }: { id: string }) {
  const { t } = useTranslation();
  const booking = useQuery({
    ...queries.booking(id),
    // The provider tells the server when the payment is done.
    refetchInterval: ({ state }) => (state.data?.status === 'PENDING_PAYMENT' ? 2500 : false),
    staleTime: 0,
  });
  const { data } = booking;
  if (!data) {
    return (
      <Screen title={t('checkout.title')}>
        <QueryView query={booking}>{() => null}</QueryView>
      </Screen>
    );
  }
  if (data.status === 'CONFIRMED') {
    return <Redirect href={{ pathname: '/book/done', params: { booking: id } }} />;
  }
  if (data.status === 'CANCELLED') {
    return <Redirect href={{ pathname: '/bookings/[id]', params: { id } }} />;
  }
  if (data.status === 'EXPIRED') {
    return (
      <Screen title={t('checkout.title')}>
        <MessageState
          icon="clock"
          title={t('checkout.expired.title')}
          message={t('checkout.expired.text')}
          action={{
            label: t('checkout.expired.action'),
            onPress: () => toTimes(data.court.id),
          }}
        />
      </Screen>
    );
  }
  return <Checkout court={data.court} hours={data.hours} bookedBy={data.bookedBy} booking={data} />;
}

function Checkout({
  court,
  hours,
  bookedBy,
  booking,
}: {
  court: Court;
  hours: string[];
  bookedBy: { fullName: string; memberNo: string };
  booking?: Booking;
}) {
  const { t } = useTranslation();
  const club = useClubTime();
  const client = useQueryClient();
  const payment = booking?.payment;
  const [method, setMethod] = useState<Method>(payment?.method === 'WALLET' ? 'WALLET' : 'CARD');
  const [spots, setSpots] = useState(booking?.openSpots ?? 0);
  // The same try keeps its key, so asking again after a lost answer never books or pays twice.
  const attempt = useRef({ id: '', key: '' });
  const keyFor = (id: string) => {
    if (attempt.current.id !== id) attempt.current = { id, key: randomUUID() };
    return attempt.current.key;
  };

  const pay = useMutation({
    mutationFn: async () => {
      const { returnTo } = checkoutPage;
      const again = payment?.status === 'PENDING' && payment.method === method;
      if (booking && again && payment.checkoutUrl) return booking;
      return booking
        ? api.bookings.pay(booking.id, { method, returnTo }, keyFor(method))
        : api.bookings.create(
            { courtId: court.id, hours, method, openSpots: spots, returnTo },
            keyFor(`${method} ${spots}`),
          );
    },
    onSuccess: async (held) => {
      attempt.current = { id: '', key: '' };
      client.setQueryData(queries.booking(held.id).queryKey, held);
      void client.invalidateQueries({ queryKey: queries.courts.queryKey });
      router.setParams({ booking: held.id });
      const url = held.payment?.checkoutUrl;
      if (!url) return;
      await checkoutPage.open(url);
      await client.invalidateQueries({ queryKey: queries.booking(held.id).queryKey });
    },
  });
  const cancel = useMutation({
    mutationFn: async () => {
      if (booking) await api.bookings.cancel(booking.id);
    },
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: queries.courts.queryKey });
      toTimes(court.id);
    },
  });

  const price = court.pricePiastres * hours.length;
  const deposit = court.depositPiastres * hours.length;
  const busy = pay.isPending || cancel.isPending;
  const failure = payment?.status === 'FAILED' ? payment.failure : null;
  const reason = failure === 'CARD_INVALID' ? 'card' : 'failed';
  const day = club.dayOf(hours[0] ?? '');
  const rows = [
    ['date', `${club.weekday(day)} ${club.dayMonth(day, 'long')} ${day.slice(0, 4)}`],
    ['slots', club.hourRanges(hours)],
    ['bookedBy', t('checkout.who', { name: bookedBy.fullName, memberNo: bookedBy.memberNo })],
    ['players', `${court.players}`],
    ['total', t('checkout.totalValue', { price: money(price, t), hours: hours.length })],
    ['each', t('checkout.about', { price: money(roundUp(price / court.players), t) })],
  ];
  const error = pay.error ?? cancel.error;
  return (
    <Screen
      title={t('checkout.title')}
      onBack={booking ? () => cancel.mutate() : goBack}
      footer={
        <ActionBar>
          {error ? (
            <Text variant="caption" color="red" accessibilityRole="alert">
              {errorMessage(error, t)}
            </Text>
          ) : null}
          <Button
            title={
              payment?.status === 'PENDING'
                ? t('checkout.again')
                : t('checkout.pay', { price: money(deposit, t) })
            }
            size="bar"
            loading={busy}
            onPress={() => pay.mutate()}
          />
        </ActionBar>
      }
    >
      {payment?.status === 'PENDING' ? (
        <View style={styles.waiting} accessibilityLiveRegion="polite">
          <Text variant="caption" color="amber">
            {t('checkout.waiting')}
          </Text>
        </View>
      ) : null}
      <Card style={{ gap: 10 }}>
        <Text variant="sheetTitle" accessibilityRole="header">
          {court.name}
        </Text>
        {rows.map(([key, value]) => (
          <View key={key} style={styles.row}>
            <Text variant="caption" color="steel">
              {t(`checkout.${key}`)}
            </Text>
            <Text variant="caption" style={styles.value}>
              {value}
            </Text>
          </View>
        ))}
      </Card>
      <Card style={{ gap: 12, marginTop: -12 }}>
        <Text variant="cardTitle" accessibilityRole="header">
          {t('checkout.payment')}
        </Text>
        <View style={styles.deposit}>
          <Text variant="row">{t('checkout.deposit', { price: money(deposit, t) })}</Text>
          <Text variant="caption" color="steel">
            {price > deposit
              ? t('checkout.rest', { price: money(price - deposit, t) })
              : t('checkout.restNone')}
          </Text>
        </View>
        <View accessibilityRole="radiogroup" style={styles.methods}>
          {(['CARD', 'WALLET'] as const).map((one) => (
            <Pressable
              key={one}
              accessibilityRole="radio"
              accessibilityLabel={t(`checkout.${one}`)}
              aria-checked={method === one}
              onPress={() => setMethod(one)}
              style={[styles.method, method === one && styles.methodOn]}
            >
              <View style={[styles.radio, method === one && { borderWidth: 5 }]} />
              <Text variant="label">{t(`checkout.${one}`)}</Text>
            </Pressable>
          ))}
        </View>
        <Text variant="caption" color="steel">
          {t('checkout.secure')}
        </Text>
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text variant="row">{t('checkout.more')}</Text>
            <Text variant="caption" color="steel">
              {t('checkout.moreText')}
            </Text>
          </View>
          <Toggle
            label={t('checkout.more')}
            value={spots > 0}
            // The places are part of the booking, which is already held.
            disabled={!!booking}
            onChange={(on) => setSpots(on ? 1 : 0)}
          />
        </View>
        {spots > 0 ? (
          <View style={styles.row}>
            <Text variant="label" style={{ flex: 1 }}>
              {t('checkout.spots')}
            </Text>
            <Step
              label={t('checkout.fewer')}
              sign="−"
              disabled={!!booking || spots <= 1}
              onPress={() => setSpots(spots - 1)}
            />
            <Text variant="row" accessibilityLiveRegion="polite" style={styles.count}>
              {spots}
            </Text>
            <Step
              label={t('checkout.extra')}
              sign="+"
              disabled={!!booking || spots >= court.players - 1}
              onPress={() => setSpots(spots + 1)}
            />
          </View>
        ) : null}
        <Text variant="caption" color="steel">
          {t('checkout.cancelFree')}
        </Text>
      </Card>
      <BottomSheet
        visible={failure !== null && !busy}
        closeLabel={t(`checkout.${reason}.leave`)}
        onClose={() => cancel.mutate()}
      >
        <View style={styles.failure} accessibilityRole="alert">
          <View style={styles.failureIcon}>
            <Icon name="info" size={24} color={colors.red} />
          </View>
          <Text variant="cardTitle" accessibilityRole="header" style={styles.center}>
            {t(`checkout.${reason}.title`)}
          </Text>
          <Text color="steel" style={styles.center}>
            {t(`checkout.${reason}.text`)}
          </Text>
          <Button
            title={t(`checkout.${reason}.retry`)}
            size="card"
            style={styles.stretch}
            onPress={() => pay.mutate()}
          />
          <Button
            title={t(`checkout.${reason}.leave`)}
            variant="link"
            size="link"
            style={styles.stretch}
            onPress={() => cancel.mutate()}
          />
        </View>
      </BottomSheet>
    </Screen>
  );
}

/** To whole pounds, so that the shares always cover the price. */
const roundUp = (piastres: number) => Math.ceil(piastres / 100) * 100;

function Step(props: { label: string; sign: string; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={props.label}
      aria-disabled={props.disabled}
      disabled={props.disabled}
      onPress={props.onPress}
      style={[styles.step, props.disabled && { opacity: 0.4 }]}
    >
      <Text variant="cardTitle" color="ink">
        {props.sign}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  value: { flexShrink: 1, textAlign: 'right', fontFamily: fonts.semiBold },
  deposit: {
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.blue,
    backgroundColor: colors.tint,
  },
  methods: { flexDirection: 'row', gap: 12 },
  method: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  methodOn: { borderColor: colors.blue, backgroundColor: colors.tint },
  radio: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: colors.navy,
    backgroundColor: colors.white,
  },
  step: {
    width: touchTarget,
    height: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.blue,
  },
  count: { minWidth: 24, textAlign: 'center' },
  waiting: { borderRadius: 12, padding: 14, backgroundColor: colors.amberTint },
  failure: { alignItems: 'center', gap: 12 },
  failureIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.redTint,
  },
  center: { textAlign: 'center' },
  stretch: { alignSelf: 'stretch' },
});
