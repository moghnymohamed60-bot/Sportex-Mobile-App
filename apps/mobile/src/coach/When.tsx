import { addDays } from '@sportex/shared';
import { BottomSheet, Button, Icon, Text, colors, radius, space } from '@sportex/ui';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useClubTime } from '../lib/club-time';

interface SheetProps {
  visible: boolean;
  onClose: () => void;
}

const monthOf = (day: string) => day.slice(0, 7);
const shift = (month: string, by: number) => {
  const [year = 0, index = 1] = month.split('-').map(Number);
  return new Date(Date.UTC(year, index - 1 + by, 1)).toISOString().slice(0, 7);
};

/** A month of days. Weeks start on Saturday, as in the training plan. */
export function DaySheet(
  props: SheetProps & {
    title: string;
    first: string;
    selected?: string;
    onSelect: (day: string) => void;
  },
) {
  const { visible, onClose, title, first, selected, onSelect } = props;
  const { t } = useTranslation();
  const club = useClubTime();
  const [month, setMonth] = useState(monthOf(selected ?? first));
  const start = `${month}-01`;
  // Saturday is day 6 of a JavaScript week.
  const blanks = (new Date(`${start}T00:00:00Z`).getUTCDay() + 1) % 7;
  const days: string[] = [];
  for (let day = start; monthOf(day) === month; day = addDays(day, 1)) days.push(day);
  const cells = [...Array<undefined>(blanks).fill(undefined), ...days];
  while (cells.length % 7) cells.push(undefined);
  const heading = addDays(start, 7 - blanks);
  return (
    <BottomSheet visible={visible} onClose={onClose} closeLabel={t('common.close')} title={title}>
      <View style={styles.month}>
        <Turn
          back
          label={t('coach.add.previousMonth')}
          disabled={month <= monthOf(first)}
          onPress={() => setMonth(shift(month, -1))}
        />
        <Text variant="cardTitle" accessibilityLiveRegion="polite">
          {club.month(start, 'long')} {month.slice(0, 4)}
        </Text>
        <Turn label={t('coach.add.nextMonth')} onPress={() => setMonth(shift(month, 1))} />
      </View>
      <View accessibilityRole="radiogroup" accessibilityLabel={title}>
        <View style={{ flexDirection: 'row' }}>
          {Array.from({ length: 7 }, (_, index) => (
            <Text key={index} variant="caption" color="steel" style={styles.weekday}>
              {club.weekday(addDays(heading, index))}
            </Text>
          ))}
        </View>
        {Array.from({ length: cells.length / 7 }, (_, week) => (
          <View key={week} style={{ flexDirection: 'row' }}>
            {cells.slice(week * 7, week * 7 + 7).map((day, index) => {
              if (!day) return <View key={index} style={styles.cell} />;
              const on = day === selected;
              const past = day < first;
              return (
                <Pressable
                  key={day}
                  accessibilityRole="radio"
                  accessibilityLabel={club.dayLabel(day, 'long')}
                  aria-checked={on}
                  aria-disabled={past}
                  disabled={past}
                  onPress={() => {
                    onSelect(day);
                    onClose();
                  }}
                  style={[styles.cell, on && styles.on, past && { opacity: 0.4 }]}
                >
                  <Text variant="row" color={on ? 'white' : 'navy'}>
                    {club.dayNumber(day)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    </BottomSheet>
  );
}

function Turn(props: { label: string; back?: boolean; disabled?: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={props.label}
      aria-disabled={props.disabled}
      disabled={props.disabled}
      onPress={props.onPress}
      style={[styles.turn, props.disabled && { opacity: 0.4 }]}
    >
      <Icon name={props.back ? 'back' : 'chevron'} size={20} color={colors.navy} />
    </Pressable>
  );
}

const STEP = 15;
const ROW = 44;
const clock = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
/** Every quarter of an hour from 6 AM to the last one before midnight. */
const times = Array.from({ length: (18 * 60) / STEP }, (_, index) => clock(6 * 60 + index * STEP));

/** Start and end, each in its own column. A new start keeps the length of the session. */
export function TimeSheet(
  props: SheetProps & { from?: string; to?: string; onSelect: (from: string, to: string) => void },
) {
  const { visible, onClose, onSelect } = props;
  const { t } = useTranslation();
  const [draft, setDraft] = useState({ from: props.from ?? '17:00', to: props.to ?? '18:30' });
  const setFrom = (from: string) => {
    const length = Math.max(STEP, minutesOf(draft.to) - minutesOf(draft.from));
    setDraft({ from, to: clock(Math.min(minutesOf(from) + length, 24 * 60 - STEP)) });
  };
  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      closeLabel={t('common.close')}
      title={t('coach.add.time')}
    >
      <View style={{ flexDirection: 'row', gap: space.lg }}>
        <Column
          label={t('coach.add.starts')}
          options={times.slice(0, -1)}
          value={draft.from}
          onSelect={setFrom}
        />
        <Column
          label={t('coach.add.ends')}
          options={times.filter((time) => time > draft.from)}
          value={draft.to}
          onSelect={(to) => setDraft({ ...draft, to })}
        />
      </View>
      <Button
        title={t('common.done')}
        onPress={() => {
          onSelect(draft.from, draft.to);
          onClose();
        }}
      />
    </BottomSheet>
  );
}

function Column(props: {
  label: string;
  options: string[];
  value: string;
  onSelect: (time: string) => void;
}) {
  const { label, options, value, onSelect } = props;
  const club = useClubTime();
  const list = useRef<ComponentRef<typeof ScrollView>>(null);
  const index = options.indexOf(value);
  const first = options[0];
  useEffect(() => {
    list.current?.scrollTo({ y: Math.max(0, (index - 2) * ROW), animated: false });
    // Only when the list itself changes. A tap must not move it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [first]);
  return (
    <View style={{ flex: 1, gap: space.sm }}>
      <Text variant="label" color="steel">
        {label}
      </Text>
      <ScrollView
        ref={list}
        accessibilityRole="radiogroup"
        accessibilityLabel={label}
        contentOffset={{ x: 0, y: Math.max(0, (index - 2) * ROW) }}
        style={{ height: ROW * 5 }}
      >
        {options.map((time) => {
          const on = time === value;
          const name = club.wallTime(time);
          return (
            <Pressable
              key={time}
              accessibilityRole="radio"
              accessibilityLabel={name}
              aria-checked={on}
              onPress={() => onSelect(time)}
              style={[styles.time, on && styles.on]}
            >
              <Text variant="row" color={on ? 'white' : 'navy'}>
                {name}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  month: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  turn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  weekday: { flex: 1, textAlign: 'center' },
  cell: {
    flex: 1,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
  },
  on: { backgroundColor: colors.blue },
  time: { height: ROW, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md },
});
