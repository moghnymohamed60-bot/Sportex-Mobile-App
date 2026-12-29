import { zodResolver } from '@hookform/resolvers/zod';
import {
  bodyAreas,
  bodySides,
  hasSide,
  reportInjurySchema,
  type BodyArea,
  type InjuryForm,
  type ReportInjuryInput,
} from '@sportex/shared';
import {
  ActionBar,
  Avatar,
  Button,
  FilterChip,
  Icon,
  MessageState,
  Card,
  Segments,
  SuccessScreen,
  Text,
  TextArea,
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
import { api } from '../../../../../src/auth/session';
import { PickerSheet } from '../../../../../src/coach/PickerSheet';
import { useClubTime } from '../../../../../src/lib/club-time';
import { errorMessage } from '../../../../../src/lib/error-message';
import { confirmed } from '../../../../../src/lib/feedback';
import { queries } from '../../../../../src/lib/queries';
import { dots, firstName, initials } from '../../../../../src/lib/text';
import { QueryView, Screen, goBack } from '../../../../../src/ui/Screen';

export default function Injury() {
  const { playerId } = useLocalSearchParams<{ playerId: string }>();
  const { t } = useTranslation();
  const client = useQueryClient();
  const form = useQuery(queries.coach.injury(playerId));
  const send = useMutation({
    mutationFn: (input: ReportInjuryInput) => api.coach.reportInjury(playerId, input),
    onSuccess: () => confirmed(),
    // Also after a refusal, because the player may be on hold by now.
    onSettled: () => client.invalidateQueries({ queryKey: ['coach'] }),
  });
  const data = form.data;
  if (send.data && data) return <Sent data={data} input={send.variables} sent={send.data} />;
  if (data && data.status === 'CLEARED' && data.doctor)
    return (
      <Form
        data={data}
        doctor={data.doctor}
        sending={send.isPending}
        error={send.error ? errorMessage(send.error, t) : undefined}
        onSend={(input) => send.mutate(input)}
      />
    );
  return (
    <Screen title={t('coach.injury.title')} subtitle={data?.player.name} onRefresh={form.refetch}>
      <QueryView query={form}>
        {({ status, player }) =>
          status === 'MEDICAL_HOLD' ? (
            <MessageState
              icon="alert"
              title={t('coach.injury.already', { name: player.name })}
              message={t('coach.injury.alreadyText')}
              action={{ label: t('common.back'), onPress: goBack }}
            />
          ) : (
            <MessageState
              icon="alert"
              title={t('coach.injury.noDoctorTitle')}
              message={t('coach.injury.noDoctor')}
              action={{ label: t('common.back'), onPress: goBack }}
            />
          )
        }
      </QueryView>
    </Screen>
  );
}

function Form(props: {
  data: InjuryForm;
  doctor: string;
  sending: boolean;
  error?: string;
  onSend: (input: ReportInjuryInput) => void;
}) {
  const { data, doctor, sending, error, onSend } = props;
  const { t } = useTranslation();
  const club = useClubTime();
  const [choosing, setChoosing] = useState(false);
  const [moment, setMoment] = useState(0);
  const { control, setValue, handleSubmit, formState } = useForm({
    resolver: zodResolver(reportInjurySchema),
    mode: 'onChange',
    defaultValues: {
      description: '',
      stopTraining: true,
      // The first moment is now, during a session when one is on.
      sessionId: data.moments[0]?.sessionId ?? undefined,
    },
  });
  const values = useWatch({ control });
  const set = <K extends Parameters<typeof setValue>[0]>(
    name: K,
    value: Parameters<typeof setValue<K>>[1],
  ) => setValue(name, value, { shouldValidate: true });
  const pickArea = (area: BodyArea) => {
    set('bodyArea', area);
    if (!hasSide(area)) set('side', undefined);
  };
  const pickMoment = (index: number) => {
    const picked = data.moments[index];
    setMoment(index);
    set('sessionId', picked?.sessionId ?? undefined);
    set('happenedAt', index === 0 ? undefined : picked?.at);
  };
  const when = ({ at, title }: InjuryForm['moments'][number]) => {
    const day = club.dayOf(at);
    const time = club.time(at);
    return dots(
      day === data.today ? t('coach.injury.today', { time }) : `${club.dayLabel(day)}, ${time}`,
      title && t('coach.injury.during', { title }),
    );
  };
  const picked = data.moments[moment];
  const { player } = data;
  return (
    <Screen
      title={t('coach.injury.title')}
      subtitle={dots(player.name, player.shirtNo !== null && `#${player.shirtNo}`)}
      footer={
        <ActionBar>
          {error || !formState.isValid ? (
            <Text
              variant="caption"
              color={error ? 'red' : 'steel'}
              {...(error && { accessibilityRole: 'alert' })}
              style={{ textAlign: 'center' }}
            >
              {error ?? t('coach.injury.missing')}
            </Text>
          ) : null}
          <Button
            variant="alarm"
            title={t('coach.injury.send')}
            disabled={!formState.isValid}
            loading={sending}
            onPress={() => void handleSubmit((input) => onSend(input))()}
          />
        </ActionBar>
      }
    >
      <View style={{ gap: space.lg }}>
        {picked ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${t('coach.injury.when')} ${when(picked)}`}
            onPress={() => setChoosing(true)}
          >
            <Card style={styles.moment}>
              <Icon name="clock" size={20} color={colors.steel} />
              <Text style={{ flex: 1 }}>{when(picked)}</Text>
              <Icon name="chevron" size={18} />
            </Card>
          </Pressable>
        ) : null}
        <Group label={t('coach.injury.where')}>
          <View
            accessibilityRole="radiogroup"
            accessibilityLabel={t('coach.injury.where')}
            style={styles.wrap}
          >
            {bodyAreas.map((area) => (
              <FilterChip
                key={area}
                shape="box"
                label={t(`coach.injury.area.${area}`)}
                selected={area === values.bodyArea}
                onPress={() => pickArea(area)}
              />
            ))}
          </View>
        </Group>
        {!values.bodyArea || hasSide(values.bodyArea) ? (
          <Group label={t('coach.injury.side')}>
            <Segments
              label={t('coach.injury.side')}
              options={bodySides.map((value) => ({
                value,
                label: t(`coach.injury.sides.${value}`),
              }))}
              value={values.side}
              onChange={(value) => set('side', value)}
            />
          </Group>
        ) : null}
        <Group label={t('coach.injury.pain')}>
          <View
            accessibilityRole="radiogroup"
            accessibilityLabel={t('coach.injury.pain')}
            style={[styles.wrap, { gap: space.sm }]}
          >
            {Array.from({ length: 11 }, (_, level) => {
              const on = level === values.painLevel;
              return (
                <Pressable
                  key={level}
                  accessibilityRole="radio"
                  accessibilityLabel={`${level}`}
                  aria-checked={on}
                  onPress={() => set('painLevel', level)}
                  style={[styles.level, on && styles.levelOn]}
                >
                  <Text variant="label" color={on ? 'white' : 'steel'}>
                    {level}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Group>
        <TextArea
          label={t('coach.injury.what')}
          placeholder={t('coach.injury.whatPlaceholder')}
          value={values.description}
          onChangeText={(text) => set('description', text)}
          maxLength={2000}
        />
        <Card style={styles.stop}>
          <View style={{ flex: 1 }}>
            <Text variant="row">{t('coach.injury.stop')}</Text>
            <Text variant="caption" color="steel">
              {t('coach.injury.stopText', { name: firstName(player.name) })}
            </Text>
          </View>
          <Toggle
            label={t('coach.injury.stop')}
            value={!!values.stopTraining}
            onChange={(value) => set('stopTraining', value)}
          />
        </Card>
        <Card style={{ gap: space.md, padding: space.lg }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Avatar initials={initials(doctor.replace(/^Dr\.?\s+/, ''))} tone="lime" />
            <View style={{ flex: 1 }}>
              <Text variant="row">{t('coach.injury.sendsTo', { doctor })}</Text>
              <Text variant="caption" color="steel">
                {t('coach.injury.clubDoctor')}
              </Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <Icon name="lock" size={16} color={colors.steel} />
            <Text variant="caption" color="steel" style={{ flex: 1 }}>
              {t('coach.injury.private')}
            </Text>
          </View>
        </Card>
      </View>
      <PickerSheet
        visible={choosing}
        title={t('coach.injury.when')}
        options={data.moments.map((option, index) => ({
          key: `${index}`,
          title: index === 0 ? t('coach.injury.now') : (option.title ?? ''),
          details:
            index === 0
              ? when(option)
              : `${club.dayLabel(club.dayOf(option.at))}, ${club.time(option.at)}`,
        }))}
        selected={`${moment}`}
        onSelect={(key) => pickMoment(Number(key))}
        onClose={() => setChoosing(false)}
      />
    </Screen>
  );
}

function Sent(props: {
  data: InjuryForm;
  input: ReportInjuryInput;
  sent: Awaited<ReturnType<typeof api.coach.reportInjury>>;
}) {
  const { data, input, sent } = props;
  const { t } = useTranslation();
  const club = useClubTime();
  const area = t(`coach.injury.area.${input.bodyArea}`);
  return (
    <SuccessScreen
      title={t('coach.injury.sent')}
      subtitle={t(
        sent.status === 'MEDICAL_HOLD' ? 'coach.injury.sentHold' : 'coach.injury.sentPlain',
        { doctor: sent.doctor, name: firstName(data.player.name) },
      )}
      card={{
        title: dots(
          data.player.name,
          input.side
            ? t(`coach.injury.part.${input.side}`, { area: area.toLocaleLowerCase('en') })
            : area,
        ),
        details: dots(
          t('coach.injury.sentDetails', { pain: input.painLevel }),
          t('coach.injury.sentAt', { time: club.time(sent.sentAt) }),
        ),
      }}
      primary={{
        label: t('coach.player.back'),
        onPress: () => router.dismissTo('/coach/players'),
      }}
    />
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
  moment: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  level: {
    width: 52,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  levelOn: { backgroundColor: colors.red, borderColor: colors.red },
  stop: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg },
});
