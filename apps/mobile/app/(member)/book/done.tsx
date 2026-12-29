import { SuccessScreen } from '@sportex/ui';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useClubTime } from '../../../src/lib/club-time';
import { useConfirmed } from '../../../src/lib/feedback';
import { queries } from '../../../src/lib/queries';
import { money } from '../../../src/lib/format';
import { dots } from '../../../src/lib/text';
import { QueryView, Screen } from '../../../src/ui/Screen';

export default function Done() {
  const { booking: id = '' } = useLocalSearchParams<{ booking: string }>();
  const { t } = useTranslation();
  const club = useClubTime();
  const client = useQueryClient();
  const booking = useQuery(queries.booking(id));
  const { data } = booking;
  useConfirmed(data?.status === 'CONFIRMED');
  useEffect(() => {
    // Payments, the schedule, Home and the notifications all show the new booking.
    void client.invalidateQueries();
  }, [client]);

  if (!data) {
    return (
      <Screen title={t('booked.title')}>
        <QueryView query={booking}>{() => null}</QueryView>
      </Screen>
    );
  }
  if (data.status !== 'CONFIRMED') {
    return <Redirect href={{ pathname: '/bookings/[id]', params: { id } }} />;
  }
  const rest = data.pricePiastres - data.depositPiastres;
  const deposit = money(data.depositPiastres, t);
  return (
    <SuccessScreen
      title={t('booked.title')}
      card={{
        title: data.court.name,
        details: [
          dots(
            club.dayLabel(club.dayOf(data.hours[0] ?? ''), 'short'),
            club.hourRanges(data.hours),
          ),
          rest > 0
            ? t('booked.money', { deposit, rest: money(rest, t) })
            : t('booked.paid', { deposit }),
        ].join('\n'),
      }}
      primary={{ label: t('common.done'), onPress: () => router.dismissTo('/services') }}
      secondary={{
        as: 'link',
        label: t('booked.manage'),
        onPress: () => router.replace({ pathname: '/bookings/[id]', params: { id } }),
      }}
    />
  );
}
