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
import { tripDays } from '../../../src/member/trips';
import { QueryView, Screen } from '../../../src/ui/Screen';

export default function TripDone() {
  const { trip: id = '' } = useLocalSearchParams<{ trip: string }>();
  const { t } = useTranslation();
  const club = useClubTime();
  const client = useQueryClient();
  const booking = useQuery(queries.tripBooking(id));
  const { data } = booking;
  useConfirmed(data?.status === 'CONFIRMED');
  useEffect(() => {
    // The trips, payments and notifications all show the new booking.
    void client.invalidateQueries();
  }, [client]);

  if (!data) {
    return (
      <Screen title={t('tripBooked.manage')}>
        <QueryView query={booking}>{() => null}</QueryView>
      </Screen>
    );
  }
  if (data.status !== 'CONFIRMED') {
    return <Redirect href={{ pathname: '/trips/booking/[id]', params: { id } }} />;
  }
  const { trip } = data;
  const toServices = () => router.dismissTo('/services');
  return (
    <SuccessScreen
      title={t('tripBooked.title')}
      subtitle={t('tripBooked.reference', { reference: data.reference })}
      card={{
        title: trip.title,
        details: [
          dots(tripDays(trip, club), t('tripBooked.meeting', { place: trip.meetingPoint })),
          ...data.passengers.map(({ name, memberNo }) =>
            t('tripBooked.person', { name, memberNo }),
          ),
          t('tripBooked.paid', { price: money(data.totalPiastres, t) }),
        ].join('\n'),
      }}
      done={{ label: t('common.done'), onPress: toServices }}
      primary={{ label: t('tripBooked.all'), onPress: () => router.dismissTo('/trips') }}
      secondary={{ as: 'button', label: t('tripBooked.back'), onPress: toServices }}
    />
  );
}
