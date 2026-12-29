import type { CourtTimes } from '@sportex/shared';
import {
  ActionBar,
  Button,
  Photo,
  Text,
  colors,
  gutter,
  radius,
  space,
  pressedStyle,
} from '@sportex/ui';
import { useQuery } from '@tanstack/react-query';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useClubTime } from '../../../src/lib/club-time';
import { photoOf } from '../../../src/lib/photo';
import { queries } from '../../../src/lib/queries';
import { money } from '../../../src/lib/format';
import { dots } from '../../../src/lib/text';
import { QueryView, Screen } from '../../../src/ui/Screen';

type Slot = CourtTimes['days'][number]['slots'][number];

export default function Times() {
  const { court: id } = useLocalSearchParams<{ court: string }>();
  const { t } = useTranslation();
  const club = useClubTime();
  const times = useQuery(queries.courtTimes(id));
  const { refetch } = times;
  const [chosenDay, setDay] = useState<string>();
  const [chosen, setChosen] = useState<string[]>([]);
  // Coming back from the checkout, the times may have changed.
  useFocusEffect(
    useCallback(() => {
      void refetch();
    }, [refetch]),
  );

  const court = times.data?.court;
  const days = times.data?.days ?? [];
  const day =
    days.find((one) => one.day === chosenDay) ??
    days.find((one) => one.slots.some((slot) => slot.free)) ??
    days[0];
  const hours = (day?.slots ?? [])
    .filter((slot) => slot.free && chosen.includes(slot.startsAt))
    .map((slot) => slot.startsAt);

  const footer = court && (
    <ActionBar>
      <View style={styles.bar}>
        <View style={{ flex: 1 }} accessibilityLiveRegion="polite">
          <Text variant="row">
            {hours.length
              ? dots(
                  t('common.hours', { count: hours.length }),
                  money(court.pricePiastres * hours.length, t),
                )
              : t('book.none')}
          </Text>
          <Text variant="caption" color="steel">
            {hours.length ? club.hourRanges(hours) : t('book.noneText')}
          </Text>
        </View>
        <Button
          title={t('book.continue')}
          disabled={!hours.length}
          style={{ minWidth: 128 }}
          onPress={() =>
            router.push({ pathname: '/book/checkout', params: { court: id, hours: hours.join() } })
          }
        />
      </View>
    </ActionBar>
  );

  return (
    <Screen title={court?.name ?? t('book.title')} onRefresh={refetch} footer={footer}>
      <QueryView query={times} shape="detail">
        {(data) => (
          <View style={{ gap: space.md }}>
            <Photo ratio="header" {...photoOf(data.court)} style={{ borderRadius: radius.lg }} />
            <Text color="steel">{data.court.surface}</Text>
            <Text variant="row">
              {dots(
                t('book.players', { count: data.court.players }),
                t('book.perHour', { price: money(data.court.pricePiastres, t) }),
              )}
            </Text>
            <Text variant="cardTitle" accessibilityRole="header" style={styles.heading}>
              {t('book.day')}
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.strip}
              contentContainerStyle={styles.stripContent}
            >
              {data.days.map((one) => (
                <Day
                  key={one.day}
                  label={`${club.weekday(one.day)} ${club.dayNumber(one.day)}`}
                  name={club.dayLabel(one.day, 'long')}
                  selected={one.day === day?.day}
                  onPress={() => {
                    setDay(one.day);
                    // One booking is for one day.
                    setChosen([]);
                  }}
                />
              ))}
            </ScrollView>
            {day ? (
              <>
                <Text variant="cardTitle" accessibilityRole="header" style={styles.heading}>
                  {t('book.times', { day: club.dayLabel(day.day) })}
                </Text>
                {day.slots.some((slot) => slot.free) ? null : (
                  <Text color="steel">{t('book.dayFull')}</Text>
                )}
                <View style={styles.slots}>
                  {day.slots.map((slot) => (
                    <SlotTile
                      key={slot.startsAt}
                      slot={slot}
                      time={club.time(slot.startsAt)}
                      selected={hours.includes(slot.startsAt)}
                      onPress={() =>
                        setChosen(
                          hours.includes(slot.startsAt)
                            ? hours.filter((hour) => hour !== slot.startsAt)
                            : [...hours, slot.startsAt],
                        )
                      }
                    />
                  ))}
                </View>
                <Text variant="caption" color="steel">
                  {t('book.hint')}
                </Text>
              </>
            ) : null}
          </View>
        )}
      </QueryView>
    </Screen>
  );
}

function Day(props: { label: string; name: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={props.name}
      aria-checked={props.selected}
      onPress={props.onPress}
      style={[styles.day, props.selected && styles.on]}
    >
      <Text variant="label" color={props.selected ? 'white' : 'navy'}>
        {props.label}
      </Text>
    </Pressable>
  );
}

function SlotTile(props: { slot: Slot; time: string; selected: boolean; onPress: () => void }) {
  const { t } = useTranslation();
  const { slot, time, selected } = props;
  const state = !slot.free ? 'booked' : selected ? 'selected' : 'available';
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={`${time}, ${t(`book.${slot.free ? 'available' : 'booked'}`)}`}
      aria-checked={selected}
      aria-disabled={!slot.free}
      disabled={!slot.free}
      onPress={props.onPress}
      style={({ pressed }) => [
        styles.slot,
        !slot.free && styles.booked,
        selected && styles.on,
        pressed && pressedStyle,
      ]}
    >
      <Text variant="row" color={selected ? 'white' : slot.free ? 'navy' : 'steel'}>
        {time}
      </Text>
      <Text variant="caption" color={selected ? 'white' : slot.free ? 'ink' : 'steel'}>
        {t(`book.${state}`)}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  heading: { paddingTop: space.md },
  strip: { flexGrow: 0, marginHorizontal: -gutter },
  stripContent: { gap: space.sm, paddingHorizontal: gutter },
  day: {
    minWidth: 60,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  on: { backgroundColor: colors.blue, borderColor: colors.blue },
  slots: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  slot: {
    // Three in a row, also on a narrow phone.
    flexBasis: '31%',
    maxWidth: '32%',
    flexGrow: 1,
    minHeight: 64,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.blue,
    backgroundColor: colors.white,
  },
  booked: { borderColor: colors.greyTint, backgroundColor: colors.greyTint },
});
