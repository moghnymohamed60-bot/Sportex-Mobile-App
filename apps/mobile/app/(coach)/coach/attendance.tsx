import type { AttendanceMark, CoachAttendance } from '@sportex/shared';
import {
  ActionBar,
  Badge,
  Button,
  Card,
  MessageState,
  SelectField,
  SuccessScreen,
  Text,
  colors,
  radius,
  space,
} from '@sportex/ui';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { api } from '../../../src/auth/session';
import { PickerSheet } from '../../../src/coach/PickerSheet';
import { useCoachTeam } from '../../../src/coach/team';
import { useClubTime } from '../../../src/lib/club-time';
import { errorMessage } from '../../../src/lib/error-message';
import { confirmed } from '../../../src/lib/feedback';
import { queries } from '../../../src/lib/queries';
import { dots } from '../../../src/lib/text';
import { QueryView, Screen } from '../../../src/ui/Screen';

type Player = CoachAttendance['players'][number];
const marks = ['ATTENDED', 'ABSENT'] as const;

export default function Attendance() {
  const { t } = useTranslation();
  const club = useClubTime();
  const client = useQueryClient();
  const params = useLocalSearchParams<{ session?: string }>();
  const [chosen, setChosen] = useState(params.session);
  const [choosing, setChoosing] = useState(false);
  /** What the coach changed. Everything else is as saved before. */
  const [edits, setEdits] = useState<Record<string, AttendanceMark | null>>({});
  const list = useQuery({
    ...queries.coach.attendance(useCoachTeam(), chosen),
    placeholderData: keepPreviousData,
  });
  const save = useMutation({
    mutationFn: (input: { session: string; marks: Record<string, AttendanceMark> }) =>
      api.coach.saveAttendance(input.session, {
        marks: Object.entries(input.marks).map(([playerId, status]) => ({ playerId, status })),
      }),
    onSuccess: () => {
      confirmed();
      return client.invalidateQueries({ queryKey: ['coach'] });
    },
  });

  if (save.data) {
    const { session, attended, absent, excused } = save.data;
    return (
      <SuccessScreen
        title={t('coach.attendance.saved')}
        subtitle={t(absent ? 'coach.attendance.savedAbsent' : 'coach.attendance.savedText')}
        card={{
          title: session.title,
          details: dots(
            club.dayLabel(club.dayOf(session.startsAt)),
            t('coach.attendance.attended', { count: attended }),
            absent > 0 && t('coach.attendance.absent', { count: absent }),
            excused > 0 && t('coach.attendance.excused', { count: excused }),
          ),
        }}
        primary={{
          label: t('coach.attendance.back'),
          onPress: () => router.dismissTo('/coach'),
        }}
      />
    );
  }

  const data = list.data;
  const session = data?.session;
  const markOf = (player: Player) => {
    const edit = edits[player.id];
    return edit === undefined ? player.mark : edit;
  };
  const toMark = data?.players.filter((player) => !player.excused) ?? [];
  const count = (mark: AttendanceMark) => toMark.filter((p) => markOf(p) === mark).length;
  const left = toMark.filter((player) => !markOf(player)).length;
  const full = left === 0 && toMark.length > 0;
  const all = full && count('ATTENDED') === toMark.length;
  const when = (ref: NonNullable<typeof session>) =>
    `${club.dayLabel(club.dayOf(ref.startsAt))}, ${club.time(ref.startsAt)}`;
  const setAll = (mark: AttendanceMark | null) => {
    setEdits(Object.fromEntries(toMark.map((player) => [player.id, mark])));
    save.reset();
  };
  return (
    <Screen
      title={t('coach.attendance.title')}
      subtitle={data?.team?.name}
      onRefresh={list.refetch}
      footer={
        session ? (
          <ActionBar>
            {save.error ? (
              <Text variant="caption" color="red" accessibilityRole="alert">
                {errorMessage(save.error, t)}
              </Text>
            ) : left > 0 ? (
              <Text variant="caption" color="steel" style={{ textAlign: 'center' }}>
                {t('coach.attendance.left', { count: left })}
              </Text>
            ) : null}
            <Button
              title={t('coach.attendance.save')}
              disabled={!full || list.isPlaceholderData}
              loading={save.isPending}
              onPress={() =>
                save.mutate({
                  session: session.id,
                  marks: Object.fromEntries(
                    toMark.flatMap((player) => {
                      const mark = markOf(player);
                      return mark ? [[player.id, mark]] : [];
                    }),
                  ),
                })
              }
            />
          </ActionBar>
        ) : undefined
      }
    >
      <QueryView query={list}>
        {({ players, sessions }) =>
          session ? (
            <View style={{ gap: space.md }}>
              <Text variant="caption" color="steel" accessibilityLiveRegion="polite">
                {t(all ? 'coach.attendance.hintAll' : 'coach.attendance.hint')}
              </Text>
              <SelectField
                label={t('coach.attendance.session')}
                value={dots(when(session), session.title)}
                icon="calendar"
                onPress={() => setChoosing(true)}
              />
              <Button
                variant="secondary"
                title={t(full ? 'coach.attendance.clear' : 'coach.attendance.all')}
                onPress={() => setAll(full ? null : 'ATTENDED')}
              />
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
                <Badge
                  tone="success"
                  label={t('coach.attendance.attended', { count: count('ATTENDED') })}
                />
                <Badge
                  tone="danger"
                  label={t('coach.attendance.absent', { count: count('ABSENT') })}
                />
                <Badge
                  tone="warning"
                  label={t('coach.attendance.excused', { count: players.length - toMark.length })}
                />
              </View>
              <View style={{ gap: space.sm }}>
                {players.map((player) => (
                  <Row
                    key={player.id}
                    player={player}
                    mark={markOf(player)}
                    onMark={(mark) => {
                      setEdits({ ...edits, [player.id]: mark });
                      save.reset();
                    }}
                  />
                ))}
              </View>
              <PickerSheet
                visible={choosing}
                title={t('coach.attendance.choose')}
                options={sessions.map((ref) => ({
                  key: ref.id,
                  title: ref.title,
                  details: when(ref),
                }))}
                selected={session.id}
                onSelect={(id) => {
                  setChosen(id);
                  setEdits({});
                  save.reset();
                }}
                onClose={() => setChoosing(false)}
              />
            </View>
          ) : (
            <MessageState
              icon="clipboard"
              title={t('coach.attendance.none')}
              message={t('coach.attendance.noneText')}
            />
          )
        }
      </QueryView>
    </Screen>
  );
}

const looks = {
  ATTENDED: { bg: colors.limeTint, text: 'limeDark' },
  ABSENT: { bg: colors.redTint, text: 'red' },
} as const;

function Row(props: {
  player: Player;
  mark: AttendanceMark | null;
  onMark: (mark: AttendanceMark) => void;
}) {
  const { player, mark, onMark } = props;
  const { t } = useTranslation();
  return (
    <Card style={styles.row}>
      <View style={styles.number}>
        <Text variant="caption" color="ink">
          {player.shirtNo ?? '–'}
        </Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="row">{player.name}</Text>
        <Text variant="caption" color={player.excused ? 'red' : 'steel'}>
          {t(`coach.status.${player.excused ? 'MEDICAL_HOLD' : 'CLEARED'}`)}
        </Text>
      </View>
      {player.excused ? (
        <View>
          <Badge tone="warning" label={t('coach.attendance.excusedPlayer')} />
        </View>
      ) : (
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel={player.name}
          style={{ flexDirection: 'row', gap: space.sm }}
        >
          {marks.map((value) => {
            const on = mark === value;
            const label = t(`coach.attendance.mark.${value}`);
            return (
              <Pressable
                key={value}
                accessibilityRole="radio"
                accessibilityLabel={t('coach.attendance.markPlayer', {
                  name: player.name,
                  mark: label,
                })}
                aria-checked={on}
                onPress={() => onMark(value)}
                style={[
                  styles.mark,
                  on && { backgroundColor: looks[value].bg, borderColor: looks[value].bg },
                ]}
              >
                <Text variant="caption" color={on ? looks[value].text : 'steel'}>
                  {on ? `✓ ${label}` : label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: 68,
    padding: space.md,
  },
  number: {
    width: 32,
    height: 32,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.tint,
  },
  mark: {
    minHeight: 44,
    minWidth: 52,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
});
