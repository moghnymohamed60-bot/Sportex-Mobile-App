import type { Visitor } from '@sportex/shared';
import { ActionBar, Badge, Button, Card, Icon, Text, colors } from '@sportex/ui';
import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { queries } from '../../../../src/lib/queries';
import { stepStates, visitSteps, type StepState } from '../../../../src/member/visit-steps';
import { CancelVisit, useLongDay } from '../../../../src/member/visits';
import { QueryView, Screen } from '../../../../src/ui/Screen';
import { TextLink } from '../../../../src/ui/Section';

const toServices = () => router.dismissTo('/services');
const tones = {
  PENDING: 'success',
  APPROVED: 'info',
  COMPLETED: 'info',
  REJECTED: 'danger',
  EXPIRED: 'danger',
  CANCELLED: 'danger',
} as const;

export default function InvitationRequest() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const query = useQuery(queries.visitor(id));
  const { data } = query;
  if (data?.status === 'CANCELLED') return <Cancelled />;
  const again = () => router.dismissTo({ pathname: '/visitors', params: { from: data?.id ?? '' } });
  return (
    <Screen
      title={t('visit.title')}
      onRefresh={query.refetch}
      footer={
        data?.status === 'REJECTED' || data?.status === 'EXPIRED' ? (
          <ActionBar>
            <Button title={t('visit.another')} size="bar" onPress={again} />
          </ActionBar>
        ) : data?.status === 'COMPLETED' ? (
          <ActionBar>
            <Button title={t('visit.back')} size="bar" onPress={toServices} />
          </ActionBar>
        ) : undefined
      }
    >
      <QueryView query={query}>
        {(visitor) => (
          <View style={{ gap: 10 }}>
            <Summary visitor={visitor} />
            <Journey visitor={visitor} />
            {visitor.canCancel ? (
              <View style={styles.actions}>
                <CancelVisit visitor={visitor} style={styles.action} />
                {visitor.pass ? (
                  <Button
                    title={t('visit.view')}
                    size="card"
                    style={styles.action}
                    onPress={() =>
                      router.push({ pathname: '/visitors/[id]/pass', params: { id: visitor.id } })
                    }
                  />
                ) : (
                  <Button
                    title={t('visit.check')}
                    size="card"
                    style={styles.action}
                    loading={query.isRefetching}
                    onPress={() => void query.refetch()}
                  />
                )}
              </View>
            ) : null}
          </View>
        )}
      </QueryView>
    </Screen>
  );
}

function Summary({ visitor }: { visitor: Visitor }) {
  const { t } = useTranslation();
  const longDay = useLongDay();
  return (
    <Card style={{ gap: 12 }}>
      <Text variant="caption" color="steel">
        {t('visit.request', { reference: visitor.reference })}
      </Text>
      <Text variant="sheetTitle" accessibilityRole="header">
        {visitor.name}
      </Text>
      <Badge label={t(`visit.status.${visitor.status}`)} tone={tones[visitor.status]} />
      <Text variant="caption" color="ink">
        {t('visit.date', { date: longDay(visitor.visitDate) })}
      </Text>
    </Card>
  );
}

function Journey({ visitor }: { visitor: Visitor }) {
  const { t } = useTranslation();
  const longDay = useLongDay();
  const states = stepStates(visitor);
  const { memberUntil } = visitor.invitedBy;
  const texts = {
    sent: t('visit.steps.sent.text'),
    membership: memberUntil
      ? t('visit.steps.membership.text', { date: longDay(memberUntil).replace(/^\S+ /, '') })
      : t('visit.steps.membership.over'),
    review: ['now', 'failed', 'missed'].includes(states.review)
      ? t(`visit.steps.review.${states.review as 'now' | 'failed' | 'missed'}`)
      : t('visit.steps.review.done'),
    pass: t(`visit.steps.pass.${states.pass === 'done' ? 'done' : 'later'}`),
    gate: t(
      `visit.steps.gate.${states.gate === 'done' || states.gate === 'missed' ? states.gate : 'later'}`,
    ),
  };
  return (
    <Card style={{ gap: 14 }}>
      <Text variant="cardTitle" accessibilityRole="header">
        {t('visit.journey')}
      </Text>
      {visitSteps.map((step, index) => {
        const state = states[step];
        const bad = state === 'failed' || state === 'missed';
        const label = t(`visit.state.${state}`);
        return (
          <View key={step} accessible style={styles.step}>
            <Mark state={state} number={index + 1} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="row" color={state === 'later' ? 'steel' : 'navy'}>
                {t(`visit.steps.${step}.title`)}
              </Text>
              <Text variant="caption" color={bad ? 'red' : 'steel'} style={styles.text}>
                {texts[step]}
              </Text>
              {step === 'review' && state === 'failed' && visitor.reviewNote ? (
                <Text variant="caption" color="navy" style={styles.text}>
                  {t('visit.reason', { note: visitor.reviewNote })}
                </Text>
              ) : null}
            </View>
            <Text variant="caption" color={bad ? 'red' : state === 'done' ? 'ink' : 'steel'}>
              {label}
            </Text>
          </View>
        );
      })}
    </Card>
  );
}

function Mark({ state, number }: { state: StepState; number: number }) {
  return (
    <View style={[styles.mark, styles[state]]}>
      {state === 'done' ? (
        <Icon name="check" size={18} color={colors.white} />
      ) : (
        <Text
          variant="label"
          color={
            state === 'failed' || state === 'missed' ? 'white' : state === 'now' ? 'navy' : 'steel'
          }
        >
          {state === 'failed' || state === 'missed' ? '✕' : number}
        </Text>
      )}
    </View>
  );
}

function Cancelled() {
  const { t } = useTranslation();
  return (
    <Screen
      kind="tab"
      title={t('visit.cancelledTitle')}
      trailing={<TextLink label={t('common.done')} onPress={toServices} />}
      footer={
        <ActionBar>
          <Button title={t('visit.new')} size="bar" onPress={() => router.dismissTo('/visitors')} />
        </ActionBar>
      }
    >
      <View style={{ gap: 12 }}>
        <Text variant="title" accessibilityRole="header" style={styles.center}>
          {t('visit.cancelled')}
        </Text>
        <Text color="steel" style={styles.center}>
          {t('visit.cancelledText')}
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: 12, marginTop: 6 },
  action: { flex: 1, paddingHorizontal: 6 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  text: { lineHeight: 20 },
  mark: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  done: { backgroundColor: colors.blue },
  now: { backgroundColor: colors.lime },
  later: { borderWidth: 1, borderColor: colors.toggleOff, backgroundColor: colors.white },
  failed: { backgroundColor: colors.red },
  missed: { backgroundColor: colors.red },
  center: { textAlign: 'center' },
});
