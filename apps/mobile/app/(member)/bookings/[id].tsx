import type { Booking } from '@sportex/shared';
import { Button, Card, ConfirmSheet, Photo, Text, radius, space } from '@sportex/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { api } from '../../../src/auth/session';
import { useClubTime } from '../../../src/lib/club-time';
import { errorMessage } from '../../../src/lib/error-message';
import { confirmed } from '../../../src/lib/feedback';
import { photoOf } from '../../../src/lib/photo';
import { queries } from '../../../src/lib/queries';
import { money } from '../../../src/lib/format';
import { dots, joinNames } from '../../../src/lib/text';
import { QueryView, Screen } from '../../../src/ui/Screen';
import { TextLink } from '../../../src/ui/Section';

const toServices = () => router.dismissTo('/services');

export default function BookingDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const booking = useQuery(queries.booking(id));
  const cancelled = booking.data?.status === 'CANCELLED';
  return (
    <Screen
      title={t(cancelled ? 'booking.cancelledTitle' : 'booking.title')}
      trailing={cancelled ? <TextLink label={t('common.done')} onPress={toServices} /> : null}
      onRefresh={booking.refetch}
    >
      <QueryView query={booking} shape="detail">
        {(data) => <Details booking={data} />}
      </QueryView>
    </Screen>
  );
}

function Details({ booking }: { booking: Booking }) {
  const { t } = useTranslation();
  const club = useClubTime();
  const client = useQueryClient();
  const [asking, setAsking] = useState(false);
  const cancel = useMutation({
    mutationFn: () => api.bookings.cancel(booking.id),
    onSuccess: async (saved) => {
      setAsking(false);
      confirmed();
      client.setQueryData(queries.booking(booking.id).queryKey, saved);
      await client.invalidateQueries();
    },
  });
  const { status, payment, refund } = booking;
  const deposit = money(booking.depositPiastres, t);
  const rest = money(booking.pricePiastres - booking.depositPiastres, t);
  const paid = payment?.status === 'SUCCEEDED';
  const day = club.dayOf(booking.hours[0] ?? '');
  const longDay = club.dayLabel(day);
  const length = t('common.hours', { count: booking.hours.length });
  const soon = Date.parse(booking.hours[0] ?? '') - Date.parse(booking.now) < 24 * 60 * 60_000;
  const policy = !booking.refundPiastres ? 'late' : soon ? 'policySoon' : 'policy';
  const outcome = refund
    ? t(`booking.refund${payment?.method ?? 'CARD'}`, {
        amount: money(refund.amountPiastres, t),
      })
    : paid
      ? t('booking.noRefund', { deposit })
      : '';
  return (
    <>
      <Photo ratio="header" {...photoOf(booking.court)} style={{ borderRadius: radius.lg }} />
      <Card style={{ gap: space.md }}>
        <Text
          variant="label"
          color={status === 'CANCELLED' || status === 'EXPIRED' ? 'red' : 'ink'}
        >
          {t(`booking.status.${status}`)}
        </Text>
        {status === 'CANCELLED' ? (
          <Text variant="caption" color="steel">
            {t('booking.original')}
          </Text>
        ) : null}
        <Text variant="title" accessibilityRole="header">
          {booking.court.name}
        </Text>
        <View style={{ gap: space.xs }}>
          <Text>{t('booking.when', { day: longDay, hours: length })}</Text>
          <Text>{club.hourRanges(booking.hours)}</Text>
          <Text>
            {paid ? t('booking.money', { deposit, rest }) : t('booking.unpaid', { deposit })}
          </Text>
        </View>
        {status === 'CONFIRMED' && booking.openSpots ? (
          <View>
            <Text color="steel">{t('booking.open', { count: booking.openSpots })}</Text>
            {booking.joined.length ? (
              <Text color="steel">
                {t('booking.joined', { names: joinNames(booking.joined, t) })}
              </Text>
            ) : null}
          </View>
        ) : null}
        {status === 'CANCELLED' ? <Text>{`${t('booking.free')} ${outcome}`.trim()}</Text> : null}
        {status === 'EXPIRED' ? <Text>{t('booking.expiredText')}</Text> : null}
        {status === 'PENDING_PAYMENT' ? (
          <Button
            title={t('booking.finish')}
            onPress={() =>
              router.push({ pathname: '/book/checkout', params: { booking: booking.id } })
            }
          />
        ) : null}
        <View style={styles.actions}>
          {booking.canCancel ? (
            <Button
              title={t('booking.cancel')}
              variant="secondary"
              style={styles.action}
              onPress={() => setAsking(true)}
            />
          ) : status === 'CONFIRMED' ? null : (
            <Button
              title={t('booking.another')}
              style={styles.action}
              onPress={() => router.dismissTo('/book')}
            />
          )}
          <Button
            title={t('booking.back')}
            variant="secondary"
            style={styles.action}
            onPress={toServices}
          />
        </View>
        <ConfirmSheet
          visible={asking}
          title={t('booking.sheet')}
          message={[
            dots(booking.court.name, longDay, length),
            !paid ? t('booking.nothingPaid') : t(`booking.${policy}`, { deposit }),
          ].join('\n')}
          closeLabel={t('common.close')}
          keepLabel={t('booking.keep')}
          confirmLabel={t('booking.cancel')}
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
    </>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: space.md },
  action: { flex: 1, paddingHorizontal: space.sm },
});
