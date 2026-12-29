import { ApiError, maxPassengers, type Passenger, type TripDetails } from '@sportex/shared';
import { ActionBar, Button, Card, Text, TextField, colors, radius } from '@sportex/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { randomUUID } from 'expo-crypto';
import { router, useLocalSearchParams } from 'expo-router';
import type { TFunction } from 'i18next';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { api } from '../../../../src/auth/session';
import { checkoutPage } from '../../../../src/lib/checkout-page';
import { useClubTime } from '../../../../src/lib/club-time';
import { errorMessage } from '../../../../src/lib/error-message';
import { queries } from '../../../../src/lib/queries';
import { money } from '../../../../src/lib/text';
import { tripDays, TripSummary } from '../../../../src/member/trips';
import type { PayMethod } from '../../../../src/ui/MethodPicker';
import { QueryView, Screen } from '../../../../src/ui/Screen';

interface Person extends Passenger {
  relation: string;
}

export default function BookRoute() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const { t } = useTranslation();
  const trip = useQuery(queries.trip(tripId));
  const family = useQuery(queries.family);
  if (trip.data && family.data) {
    const people = family.data.people.map(({ memberNo, fullName, relation }) => ({
      memberNo,
      name: relation ? fullName : t('tripBook.you', { name: fullName }),
      relation: relation ? t(`relation.${relation}`) : t('tripBook.member'),
    }));
    return <Book trip={trip.data} family={people} />;
  }
  const both = {
    data: undefined,
    error: trip.error ?? family.error,
    refetch: () => Promise.all([trip.refetch(), family.refetch()]),
  };
  return (
    <Screen title={t('tripBook.title')}>
      <QueryView query={both}>{() => null}</QueryView>
    </Screen>
  );
}

function Book({ trip, family }: { trip: TripDetails; family: Person[] }) {
  const { t } = useTranslation();
  const club = useClubTime();
  const client = useQueryClient();
  const you = family[0]?.memberNo;
  const [guests, setGuests] = useState<Person[]>([]);
  const [chosen, setChosen] = useState<string[]>(you && !trip.seated.includes(you) ? [you] : []);
  const [method, setMethod] = useState<PayMethod>('CARD');
  // The same order keeps its key, so asking again after a lost answer never books twice.
  const attempt = useRef({ id: '', key: '' });

  const book = useMutation({
    mutationFn: () => {
      const id = `${method} ${chosen.join(' ')}`;
      if (attempt.current.id !== id) attempt.current = { id, key: randomUUID() };
      return api.trips.book(
        trip.id,
        { passengers: chosen, method, returnTo: checkoutPage.returnTo },
        attempt.current.key,
      );
    },
    onSuccess: async (held) => {
      client.setQueryData(queries.tripBooking(held.id).queryKey, held);
      void client.invalidateQueries({ queryKey: queries.trips.queryKey });
      router.replace({ pathname: '/trips/checkout', params: { trip: held.id } });
      const url = held.payment?.checkoutUrl;
      if (!url) return;
      await checkoutPage.open(url);
      await client.invalidateQueries({ queryKey: queries.tripBooking(held.id).queryKey });
    },
    // The seats that are left have changed.
    onError: () => void client.invalidateQueries({ queryKey: queries.trips.queryKey }),
  });

  const people = [...family, ...guests];
  const limit = Math.min(trip.seatsLeft, maxPassengers);
  const problem =
    chosen.length > trip.seatsLeft
      ? t('tripBook.tooMany', { count: trip.seatsLeft })
      : chosen.length > limit
        ? t('tripBook.max', { count: maxPassengers })
        : chosen.length === 0
          ? t('tripBook.nobody')
          : book.error
            ? bookError(book.error, t)
            : null;
  const toggle = (memberNo: string) => {
    book.reset();
    setChosen(
      chosen.includes(memberNo) ? chosen.filter((no) => no !== memberNo) : [...chosen, memberNo],
    );
  };
  return (
    <Screen
      title={t('tripBook.title')}
      subtitle={`${tripDays(trip, club)} · ${trip.city}`}
      footer={
        <ActionBar>
          {problem ? (
            <Text variant="caption" color="red" accessibilityRole="alert">
              {problem}
            </Text>
          ) : null}
          <Button
            title={t('tripBook.confirm', { price: money(trip.pricePiastres * chosen.length, t) })}
            size="bar"
            disabled={chosen.length === 0 || chosen.length > limit}
            loading={book.isPending}
            onPress={() => book.mutate()}
          />
        </ActionBar>
      }
    >
      <View style={{ gap: 10 }}>
        <Card style={{ gap: 10 }}>
          <Text variant="cardTitle" accessibilityRole="header">
            {t('tripBook.who')}
          </Text>
          <Text variant="caption" color="steel">
            {t('tripBook.whoText')}
          </Text>
          {people.map((person) => (
            <PersonRow
              key={person.memberNo}
              person={person}
              price={money(trip.pricePiastres, t)}
              selected={chosen.includes(person.memberNo)}
              seated={trip.seated.includes(person.memberNo)}
              onPress={() => toggle(person.memberNo)}
            />
          ))}
        </Card>
        <AddGuest
          tripId={trip.id}
          listed={people.map(({ memberNo }) => memberNo)}
          onFound={(found) => {
            setGuests([...guests, { ...found, relation: t('tripBook.guest') }]);
            setChosen([...chosen, found.memberNo]);
          }}
        />
        <TripSummary trip={trip} count={chosen.length} method={method} onMethod={setMethod} />
      </View>
    </Screen>
  );
}

function PersonRow(props: {
  person: Person;
  price: string;
  selected: boolean;
  seated: boolean;
  onPress: () => void;
}) {
  const { person, selected, seated, onPress } = props;
  const { t } = useTranslation();
  const details = t('tripBook.id', { relation: person.relation, memberNo: person.memberNo });
  const value = seated ? t('tripBook.seated') : props.price;
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={`${person.name}, ${details}, ${value}`}
      aria-checked={selected}
      aria-disabled={seated}
      disabled={seated}
      onPress={onPress}
      style={[styles.person, selected && styles.personOn]}
    >
      <View style={{ flex: 1, gap: 8 }}>
        <Text variant="row" color={seated ? 'steel' : 'navy'}>
          {person.name}
        </Text>
        <Text variant="caption" color="steel">
          {details}
        </Text>
      </View>
      <Text variant="label" color={selected ? 'ink' : 'steel'} style={{ fontSize: 14 }}>
        {value}
      </Text>
    </Pressable>
  );
}

function AddGuest(props: {
  tripId: string;
  listed: string[];
  onFound: (found: Passenger) => void;
}) {
  const { tripId, listed, onFound } = props;
  const { t } = useTranslation();
  const [number, setNumber] = useState('');
  const [twice, setTwice] = useState(false);
  const find = useMutation({
    mutationFn: (asked: string) => api.trips.findPassenger(tripId, { number: asked }),
    onSuccess: (found) => {
      setNumber('');
      onFound(found);
    },
  });
  const verify = () => {
    const asked = number.trim();
    if (!asked) return;
    const again = listed.includes(asked);
    setTwice(again);
    if (!again) find.mutate(asked);
  };
  const error = twice ? t('tripBook.listed') : find.error ? guestError(find.error, t) : undefined;
  return (
    <Card style={{ gap: 12 }}>
      <Text variant="cardTitle" accessibilityRole="header" style={{ fontSize: 16 }}>
        {t('tripBook.add')}
      </Text>
      <View style={styles.guest}>
        <View style={{ flex: 1 }}>
          <TextField
            roomy
            label={t('tripBook.field')}
            placeholder={t('tripBook.placeholder')}
            value={number}
            onChangeText={(text) => {
              setNumber(text);
              setTwice(false);
              find.reset();
            }}
            onSubmitEditing={verify}
            error={error}
            autoCorrect={false}
            autoCapitalize="characters"
            returnKeyType="done"
            maxLength={20}
          />
        </View>
        <Button
          title={t('tripBook.verify')}
          size="card"
          style={styles.verify}
          disabled={!number.trim()}
          loading={find.isPending}
          onPress={verify}
        />
      </View>
      <View style={styles.note}>
        <Text variant="caption">{t('tripBook.note')}</Text>
      </View>
    </Card>
  );
}

const codeOf = (error: unknown) => (error instanceof ApiError ? error.code : null);

function guestError(error: unknown, t: TFunction) {
  if (codeOf(error) === 'NOT_FOUND') return t('tripBook.notFound');
  if (codeOf(error) === 'CONFLICT') return t('tripBook.already');
  return errorMessage(error, t);
}
const bookError = (error: unknown, t: TFunction) =>
  codeOf(error) === 'CONFLICT' ? t('tripBook.already') : errorMessage(error, t);

const styles = StyleSheet.create({
  person: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 86,
    padding: 13,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  personOn: { borderColor: colors.blue, backgroundColor: '#F2F7FF' },
  guest: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  // Beside the input, below the line of its label.
  verify: { flex: 1, marginTop: 36, backgroundColor: colors.navy },
  note: { padding: 14, borderRadius: 12, backgroundColor: colors.tint },
});
