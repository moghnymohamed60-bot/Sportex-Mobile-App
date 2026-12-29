import { zodResolver } from '@hookform/resolvers/zod';
import {
  ApiError,
  createSessionSchema,
  sessionTypes,
  type CoachPlan,
  type SessionType,
} from '@sportex/shared';
import {
  ActionBar,
  BottomSheet,
  Button,
  FilterChip,
  Icon,
  Card,
  Segments,
  SelectField,
  SuccessScreen,
  Text,
  TextField,
  Toggle,
  colors,
  radius,
  space,
} from '@sportex/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { z } from 'zod';
import { api } from '../../../src/auth/session';
import { PickerSheet } from '../../../src/coach/PickerSheet';
import { DaySheet, TimeSheet } from '../../../src/coach/When';
import { NoTeam, useCoachTeam } from '../../../src/coach/team';
import { useClubTime } from '../../../src/lib/club-time';
import { errorMessage } from '../../../src/lib/error-message';
import { confirmed } from '../../../src/lib/feedback';
import { queries } from '../../../src/lib/queries';
import { dots } from '../../../src/lib/text';
import { sessionTitle } from '../../../src/member/sessions';
import { QueryView, Screen } from '../../../src/ui/Screen';

export default function AddSession() {
  const { t } = useTranslation();
  const plan = useQuery(queries.coach.plan(useCoachTeam()));
  if (plan.data?.team) return <Form data={plan.data} team={plan.data.team} />;
  return (
    <Screen title={t('coach.add.title')}>
      <QueryView query={plan}>{() => <NoTeam />}</QueryView>
    </Screen>
  );
}

function Form({ data, team }: { data: CoachPlan; team: NonNullable<CoachPlan['team']> }) {
  const { t } = useTranslation();
  const club = useClubTime();
  const client = useQueryClient();
  const params = useLocalSearchParams<{ day?: string }>();
  const [sheet, setSheet] = useState<'day' | 'time' | 'opponent' | 'drill'>();
  const [drill, setDrill] = useState('');
  const { control, setValue, handleSubmit, formState } = useForm({
    resolver: zodResolver(createSessionSchema),
    mode: 'onChange',
    defaultValues: {
      teamId: team.id,
      type: 'COURT' as SessionType,
      title: '',
      day: z.iso.date().safeParse(params.day).data ?? '',
      location: '',
      drills: [] as string[],
      notify: true,
    },
  });
  const values = useWatch({ control });
  const { type = 'COURT', title = '', day, from, to, location = '', drills = [], notify } = values;
  const save = useMutation({
    mutationFn: api.coach.addSession,
    onSuccess: () => {
      confirmed();
      return client.invalidateQueries({ queryKey: ['coach'] });
    },
  });
  const set = <K extends Parameters<typeof setValue>[0]>(
    name: K,
    value: Parameters<typeof setValue<K>>[1],
  ) => {
    setValue(name, value, { shouldValidate: true });
    save.reset();
  };

  if (save.data) {
    const { session, notified } = save.data;
    return (
      <SuccessScreen
        title={t('coach.add.added')}
        subtitle={notified ? t('coach.add.notified', { count: notified }) : t('coach.add.quiet')}
        card={{
          title: sessionTitle(session, t),
          details: dots(
            club.dayLabel(club.dayOf(session.startsAt)),
            session.type === 'REST' ? t('schedule.allDay') : club.range(session),
            session.location,
          ),
        }}
        primary={{
          label: t('coach.add.back'),
          onPress: () => router.dismissTo('/coach/plan'),
        }}
      />
    );
  }

  const opponent = data.opponents.find(({ id }) => id === values.opponentId);
  const pickType = (next: SessionType) => {
    // The title of a match and of a rest day is made here until the coach writes another.
    const made = title === t('coach.add.restName') || type === 'MATCH';
    if (next === 'REST' && (!title || made)) set('title', t('coach.add.restName'));
    else if (next === 'MATCH')
      set('title', opponent ? t('coach.add.matchTitle', { opponent: opponent.name }) : '');
    else if (made) set('title', '');
    set('type', next);
  };
  const places = [
    ...new Set(data.days.flatMap(({ sessions }) => sessions.map((session) => session.location))),
  ].filter((place) => !!place && place !== location) as string[];
  const failure =
    save.error &&
    (save.error instanceof ApiError && save.error.code === 'CONFLICT'
      ? t('coach.add.clash')
      : save.error instanceof ApiError && save.error.code === 'VALIDATION_FAILED'
        ? t('coach.add.past')
        : errorMessage(save.error, t));
  const addDrill = () => {
    const name = drill.trim();
    if (name && !drills.includes(name)) set('drills', [...drills, name]);
    setDrill('');
    setSheet(undefined);
  };
  const rest = type === 'REST';
  const match = type === 'MATCH';
  return (
    <Screen
      title={t('coach.add.title')}
      subtitle={dots(team.name, t('coach.players', { count: data.players }))}
      footer={
        <ActionBar>
          {failure ? (
            <Text variant="caption" color="red" accessibilityRole="alert">
              {failure}
            </Text>
          ) : null}
          <Button
            title={notify ? t('coach.add.save') : t('coach.add.saveQuiet')}
            disabled={!formState.isValid}
            loading={save.isPending}
            onPress={() => void handleSubmit((form) => save.mutate(form))()}
          />
        </ActionBar>
      }
    >
      <View style={{ gap: space.lg }}>
        <Group label={t('coach.add.type')}>
          <Segments
            label={t('coach.add.type')}
            options={sessionTypes.map((value) => ({ value, label: t(`coach.type.${value}`) }))}
            value={type}
            onChange={pickType}
          />
        </Group>
        {match ? (
          data.opponents.length ? (
            <>
              <SelectField
                label={t('coach.add.opponent')}
                placeholder={t('coach.add.chooseOpponent')}
                value={opponent?.name}
                icon="trophy"
                onPress={() => setSheet('opponent')}
              />
              <Group label={t('coach.add.venue')}>
                <Segments
                  label={t('coach.add.venue')}
                  options={(['HOME', 'AWAY'] as const).map((value) => ({
                    value,
                    label: t(`venue.${value}`),
                  }))}
                  value={values.venue}
                  onChange={(value) => set('venue', value)}
                />
              </Group>
            </>
          ) : (
            <Text color="amber" style={styles.notice}>
              {t('coach.add.noOpponents')}
            </Text>
          )
        ) : (
          <TextField
            label={t('coach.add.name')}
            placeholder={t('coach.add.namePlaceholder')}
            value={title}
            onChangeText={(text) => set('title', text)}
            maxLength={80}
          />
        )}
        <SelectField
          label={t('coach.add.date')}
          placeholder={t('coach.add.chooseDate')}
          value={day ? `${club.weekday(day)} ${club.dayMonth(day, 'long')}` : undefined}
          icon="calendar"
          onPress={() => setSheet('day')}
        />
        {rest ? null : (
          <>
            <SelectField
              label={t('coach.add.time')}
              placeholder={t('coach.add.chooseTime')}
              value={from && to ? `${club.wallTime(from)} – ${club.wallTime(to)}` : undefined}
              icon="clock"
              onPress={() => setSheet('time')}
            />
            <View style={{ gap: space.xs }}>
              <TextField
                icon="pin"
                label={t('coach.add.place')}
                placeholder={t('coach.add.choosePlace')}
                value={location}
                onChangeText={(text) => set('location', text)}
                maxLength={80}
              />
              {places.length ? (
                <View style={styles.wrap}>
                  {places.map((place) => (
                    <FilterChip
                      key={place}
                      label={place}
                      selected={false}
                      onPress={() => set('location', place)}
                    />
                  ))}
                </View>
              ) : null}
            </View>
          </>
        )}
        <Group label={t(rest ? 'coach.add.tips' : 'coach.add.drills')}>
          <View style={styles.wrap}>
            {drills.map((name) => (
              <Pressable
                key={name}
                accessibilityRole="button"
                accessibilityLabel={t('coach.add.removeDrill', { name })}
                onPress={() =>
                  set(
                    'drills',
                    drills.filter((other) => other !== name),
                  )
                }
                style={styles.target}
              >
                <View style={styles.drill}>
                  <Text variant="chip" color="ink">
                    {name}
                  </Text>
                  <Text variant="chip" color="ink">
                    ✕
                  </Text>
                </View>
              </Pressable>
            ))}
            {drills.length < 12 ? (
              <FilterChip
                label={`+ ${t(rest ? 'coach.add.addTip' : 'coach.add.addDrill')}`}
                selected={false}
                onPress={() => setSheet('drill')}
              />
            ) : null}
          </View>
        </Group>
        <Card style={styles.notify}>
          <Icon name="bell" color={colors.navy} />
          <View style={{ flex: 1 }}>
            <Text variant="row">{t('coach.add.notify')}</Text>
            <Text color="steel">{t('coach.add.notifyText')}</Text>
          </View>
          <Toggle
            label={t('coach.add.notify')}
            value={!!notify}
            onChange={(value) => set('notify', value)}
          />
        </Card>
      </View>
      {sheet === 'day' ? (
        <DaySheet
          visible
          title={t('coach.add.date')}
          first={data.today}
          selected={day || undefined}
          onSelect={(value) => set('day', value)}
          onClose={() => setSheet(undefined)}
        />
      ) : null}
      {sheet === 'time' ? (
        <TimeSheet
          visible
          from={from}
          to={to}
          onSelect={(start, end) => {
            set('from', start);
            set('to', end);
          }}
          onClose={() => setSheet(undefined)}
        />
      ) : null}
      <PickerSheet
        visible={sheet === 'opponent'}
        title={t('coach.add.opponent')}
        options={data.opponents.map(({ id, name }) => ({ key: id, title: name }))}
        selected={opponent?.id}
        onSelect={(id) => {
          const name = data.opponents.find((team) => team.id === id)?.name ?? '';
          set('opponentId', id);
          set('title', t('coach.add.matchTitle', { opponent: name }));
        }}
        onClose={() => setSheet(undefined)}
      />
      <BottomSheet
        visible={sheet === 'drill'}
        onClose={() => setSheet(undefined)}
        closeLabel={t('common.close')}
        title={t(rest ? 'coach.add.tips' : 'coach.add.addDrill')}
      >
        <TextField
          label={t(rest ? 'coach.add.tips' : 'coach.add.drillName')}
          value={drill}
          onChangeText={setDrill}
          onSubmitEditing={addDrill}
          maxLength={60}
          autoFocus
        />
        <Button title={t('coach.add.addTip')} disabled={!drill.trim()} onPress={addDrill} />
      </BottomSheet>
    </Screen>
  );
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={{ gap: space.sm }}>
      <Text variant="label">{label}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  notice: { padding: space.lg, borderRadius: radius.md, backgroundColor: colors.amberTint },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.sm },
  target: { minHeight: 44, justifyContent: 'center' },
  drill: {
    flexDirection: 'row',
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    borderRadius: radius.sm,
    backgroundColor: colors.tint,
  },
  notify: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg },
});
