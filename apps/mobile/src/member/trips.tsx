import type { Trip } from '@sportex/shared';
import { Card, Text, colors, fonts } from '@sportex/ui';
import type { TFunction } from 'i18next';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, StyleSheet, View } from 'react-native';
import { useClubTime, type ClubTime } from '../lib/club-time';
import { money } from '../lib/text';
import { Fact } from '../ui/Fact';
import { MethodPicker, type PayMethod } from '../ui/MethodPicker';

const DAY = 24 * 60 * 60_000;
/** From here on, the chip says that there are only a few. */
const FEW = 5;
type Dates = Pick<Trip, 'startsAt' | 'endsAt'>;

/** "Sat 12 Dec", or "Thu 24 – Sat 26 Dec" for more days. */
export function tripDays({ startsAt, endsAt }: Dates, club: ClubTime): string {
  const [first, last] = [club.dayOf(startsAt), club.dayOf(endsAt)];
  if (first === last) return club.dayLabel(first);
  const start =
    first.slice(0, 7) === last.slice(0, 7)
      ? `${club.weekday(first)} ${club.dayNumber(first)}`
      : club.dayLabel(first);
  return `${start} – ${club.dayLabel(last)}`;
}

export const tripLength = ({ startsAt, endsAt }: Dates, club: ClubTime) =>
  Math.round((Date.parse(club.dayOf(endsAt)) - Date.parse(club.dayOf(startsAt))) / DAY) + 1;

export const seatsText = (count: number, t: TFunction) =>
  count === 0 ? t('trips.full') : t(count <= FEW ? 'trips.few' : 'trips.seats', { count });

/** Decorative. The name of the trip is always beside it. */
export function TripPhoto({
  url,
  height,
  round,
}: {
  url: string | null;
  height: number;
  round?: number;
}) {
  return (
    <Image
      source={url ? { uri: url } : undefined}
      accessible={false}
      resizeMode="cover"
      style={{ height, borderRadius: round, backgroundColor: colors.navy }}
    />
  );
}

/** What is booked, what it costs and how it is paid. */
export function TripSummary(props: {
  trip: Pick<Trip, 'title' | 'photoUrl' | 'startsAt' | 'endsAt' | 'pricePiastres'>;
  count: number;
  method: PayMethod;
  onMethod: (method: PayMethod) => void;
  children?: ReactNode;
}) {
  const { trip, count, method, onMethod, children } = props;
  const { t } = useTranslation();
  const club = useClubTime();
  return (
    <Card style={{ gap: 12 }}>
      <TripPhoto url={trip.photoUrl} height={120} round={12} />
      <View>
        <Text variant="cardTitle" accessibilityRole="header">
          {trip.title}
        </Text>
        <Text variant="caption" color="steel">
          {tripDays(trip, club)}
        </Text>
      </View>
      {children}
      <Fact
        label={t('tripBook.passengers')}
        value={t('tripBook.each', { count, price: money(trip.pricePiastres, t) })}
      />
      <Fact label={t('tripBook.fee')} value={money(0, t)} />
      <View accessible accessibilityLiveRegion="polite" style={styles.total}>
        <Text variant="row">{t('tripBook.total')}</Text>
        <Text variant="sheetTitle" color="ink" style={{ fontFamily: fonts.bold }}>
          {money(trip.pricePiastres * count, t)}
        </Text>
      </View>
      <Text variant="label">{t('tripBook.method')}</Text>
      <MethodPicker method={method} onChange={onMethod} />
      <Text variant="caption" color="steel">
        {t('tripBook.full')}
      </Text>
      <Text variant="caption" color="steel">
        {t('checkout.secure')}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  total: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
});
