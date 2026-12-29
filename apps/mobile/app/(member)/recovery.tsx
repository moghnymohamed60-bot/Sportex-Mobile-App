import type { Recovery, RecoveryPlan } from '@sportex/shared';
import {
  Button,
  FilterChip,
  Icon,
  MessageState,
  Card,
  Text,
  colors,
  fonts,
  touchTarget,
  space,
  radius,
} from '@sportex/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, Pressable, type ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { api, useSession } from '../../src/auth/session';
import { useClubTime } from '../../src/lib/club-time';
import { errorMessage } from '../../src/lib/error-message';
import { phoneCalendar } from '../../src/lib/phone-calendar';
import { printPdf } from '../../src/lib/print-pdf';
import { confirmed } from '../../src/lib/feedback';
import { queries } from '../../src/lib/queries';
import {
  Advice,
  CheckUp,
  Findings,
  Past,
  Roadmap,
  SectionTitle,
  shortDoctor,
  StatusCard,
  TodayCard,
  useMoment,
} from '../../src/member/recovery';
import { recoveryHtml, withTask } from '../../src/member/recovery-view';
import { QueryView, Screen } from '../../src/ui/Screen';

const HOUR = 60 * 60_000;
const quick = ['school', 'swim', 'bandage', 'worse'] as const;

export default function MyRecovery() {
  const { member } = useLocalSearchParams<{ member?: string }>();
  const { t } = useTranslation();
  const query = useQuery(queries.recovery(member));
  const { data } = query;
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const person = data?.people.find(({ memberId }) => memberId === data.memberId);
  return (
    <Screen
      title={
        person && !person.you
          ? t('recovery.titleOf', { name: person.fullName.split(' ')[0] })
          : t('recovery.title')
      }
      subtitle={data?.plan?.title}
      onRefresh={query.refetch}
      scroller={scroller}
    >
      <QueryView query={query}>
        {(recovery) => (
          <View style={{ gap: space.xxl }}>
            {recovery.people.length > 1 ? <People data={recovery} /> : null}
            {recovery.plan ? (
              <Plan
                key={recovery.plan.id}
                data={recovery}
                plan={recovery.plan}
                member={member}
                scrollTo={(y) => scroller.current?.scrollTo({ y, animated: true })}
              />
            ) : (
              <NoPlan data={recovery} />
            )}
            <Past past={recovery.past} />
            <View accessible style={styles.private}>
              <Icon name="lock" size={16} />
              <Text variant="caption" color="steel" style={styles.privateText}>
                {t('recovery.private')}
              </Text>
            </View>
          </View>
        )}
      </QueryView>
    </Screen>
  );
}

/** A parent also reads the plans of children under 18. */
function People({ data }: { data: Recovery }) {
  const { t } = useTranslation();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={t('recovery.whose')}
      style={styles.chips}
    >
      {data.people.map(({ memberId, fullName }) => (
        <FilterChip
          key={memberId}
          shape="box"
          label={fullName.split(' ')[0] ?? fullName}
          selected={memberId === data.memberId}
          onPress={() => router.setParams({ member: memberId })}
        />
      ))}
    </View>
  );
}

function NoPlan({ data }: { data: Recovery }) {
  const { t } = useTranslation();
  const state = data.waiting
    ? 'waiting'
    : data.clearance.status === 'MEDICAL_HOLD'
      ? 'hold'
      : 'none';
  return (
    <MessageState
      icon={state === 'none' ? 'heart' : 'pulse'}
      title={t(`recovery.${state}Title`)}
      message={t(`recovery.${state}Text`)}
    />
  );
}

function Plan(props: {
  data: Recovery;
  plan: RecoveryPlan;
  member?: string;
  scrollTo: (y: number) => void;
}) {
  const { data, plan, member, scrollTo } = props;
  const { t } = useTranslation();
  const client = useQueryClient();
  const club = useClubTime();
  const timeZone = useSession((state) => state.user?.club.timezone ?? 'Africa/Cairo');
  const { queryKey } = queries.recovery(member);
  const contact = useQuery(queries.club);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const [question, setQuestion] = useState('');
  const [notice, setNotice] = useState<string>();
  // Where the question card is on the page, for the buttons that lead to it.
  const [top, setTop] = useState(0);
  const [card, setCard] = useState(0);

  const doctor = shortDoctor(data.doctor?.fullName ?? '');
  const { sections } = plan;
  const { checkUp } = sections;
  const reload = () => client.invalidateQueries({ queryKey: ['recovery'] });

  const task = useMutation({
    mutationFn: ({ index, done }: { index: number; done: number }) =>
      api.recovery.task(plan.id, index, done),
    onMutate: async ({ index, done }) => {
      await client.cancelQueries({ queryKey });
      const before = client.getQueryData<Recovery>(queryKey);
      if (before) client.setQueryData(queryKey, withTask(before, index, done));
    },
    onSettled: reload,
  });
  const ask = useMutation({
    mutationFn: (text: string) => api.recovery.ask(plan.id, text),
    onSuccess: () => {
      setQuestion('');
      confirmed(t('common.sent'));
      return reload();
    },
  });
  const understood = useMutation({
    mutationFn: () => api.recovery.acknowledge(plan.id),
    onSuccess: () => {
      confirmed(t('common.saved'));
      return reload();
    },
  });

  const write = (text?: string) => {
    if (text !== undefined) setQuestion(text);
    ask.reset();
    scrollTo(top + card);
    input.current?.focus();
  };
  const call = (phone: string) =>
    Linking.openURL(`tel:${phone.replace(/\s/g, '')}`).catch(() =>
      setNotice(t('recovery.callFailed', { phone })),
    );
  const addToCalendar = async (at: string, place: string) => {
    setNotice(undefined);
    const startDate = new Date(at);
    const result = await phoneCalendar
      .addOne({
        // Whoever looks at the calendar learns nothing about the injury.
        title: t('recovery.checkUp', { doctor }),
        startDate,
        endDate: new Date(startDate.getTime() + HOUR / 2),
        location: place,
        timeZone,
      })
      .catch(() => 'failed' as const);
    if (result === 'denied') setNotice(t('recovery.calendarDenied'));
    if (result === 'failed') setNotice(t('recovery.calendarFailed'));
  };
  const pdf = useMutation({
    mutationFn: () => {
      const when = (from: string, to?: string) =>
        to
          ? t('recovery.range', { from: club.dayMonth(from), to: club.dayMonth(to) })
          : t('recovery.from', { date: club.dayMonth(from) });
      return printPdf(
        recoveryHtml({
          title: plan.title,
          subtitle: `${data.people.find((one) => one.memberId === data.memberId)?.fullName ?? ''} • ${data.doctor?.fullName ?? ''}`,
          intro: plan.summary,
          parts: [
            {
              heading: t('recovery.roadmap'),
              lines: sections.roadmap.map(({ title, from, to }) => `${title}: ${when(from, to)}`),
            },
            {
              heading: t('recovery.today', { date: club.dayLabel(data.today) }),
              lines: sections.treatment.map(({ title, note }) =>
                [title, note].filter(Boolean).join(': '),
              ),
            },
            { heading: t('recovery.can'), lines: sections.canDo },
            { heading: t('recovery.avoid'), lines: sections.avoid },
            {
              heading: t('recovery.checkUp', { doctor }),
              lines: checkUp
                ? [
                    `${club.dayLabel(club.dayOf(checkUp.at))}, ${club.time(checkUp.at)}, ${checkUp.place}`,
                    ...(checkUp.note ? [checkUp.note] : []),
                  ]
                : [],
            },
            { heading: t('recovery.contactIf'), lines: sections.contactIf },
          ],
          footer: t('recovery.private'),
        }),
        plan.title,
      );
    },
  });
  const phone = contact.data?.phone;

  return (
    <View style={{ gap: space.xxl }} onLayout={({ nativeEvent }) => setTop(nativeEvent.layout.y)}>
      <StatusCard data={data} plan={plan} />
      <View style={{ gap: space.md }}>
        <TodayCard
          today={data.today}
          plan={plan}
          onTask={(index, done) => task.mutate({ index, done })}
        />
        {task.error ? <Problem text={errorMessage(task.error, t)} /> : null}
      </View>
      <Roadmap plan={plan} today={data.today} />
      <Findings plan={plan} />
      {sections.canDo.length + sections.avoid.length > 0 ? (
        <View style={{ gap: space.md }}>
          <SectionTitle>{t('recovery.doAvoid')}</SectionTitle>
          {sections.canDo.length ? (
            <Advice good title={t('recovery.can')} lines={sections.canDo} />
          ) : null}
          {sections.avoid.length ? (
            <Advice good={false} title={t('recovery.avoid')} lines={sections.avoid} />
          ) : null}
        </View>
      ) : null}
      {checkUp ? (
        <CheckUp
          doctor={doctor}
          checkUp={checkUp}
          onCalendar={() => void addToCalendar(checkUp.at, checkUp.place)}
          onChange={() =>
            write(t('recovery.changeText', { date: club.dayLabel(club.dayOf(checkUp.at)) }))
          }
        />
      ) : null}
      {notice ? <Problem text={notice} /> : null}
      {sections.contactIf.length ? (
        <View style={styles.urgent}>
          <Text variant="cardTitle" color="red" accessibilityRole="header">
            {t('recovery.contactIf')}
          </Text>
          {sections.contactIf.map((line, index) => (
            <View key={index} style={styles.bullet}>
              <View style={styles.dot} />
              <Text style={{ flex: 1 }}>{line}</Text>
            </View>
          ))}
          <View style={styles.pair}>
            {phone ? (
              <Button
                variant="alarm"
                title={t('recovery.call')}
                style={styles.half}
                onPress={() => void call(phone)}
              />
            ) : null}
            <Button
              variant="alarmOutline"
              title={t('recovery.message', { doctor })}
              style={styles.half}
              onPress={() => write()}
            />
          </View>
        </View>
      ) : null}
      <View onLayout={({ nativeEvent }) => setCard(nativeEvent.layout.y)}>
        <Card style={{ gap: space.md }}>
          <View style={{ gap: space.xs }}>
            <SectionTitle>{t('recovery.ask')}</SectionTitle>
            <Text variant="caption" color="steel">
              {t('recovery.askText', { doctor })}
            </Text>
          </View>
          <Answers questions={plan.questions} />
          <View style={styles.chips}>
            {quick.map((key) => (
              <FilterChip
                key={key}
                shape="pill"
                label={t(`recovery.quick.${key}`)}
                selected={false}
                onPress={() => write(t(`recovery.quick.${key}`))}
              />
            ))}
          </View>
          <View style={styles.compose}>
            <TextInput
              ref={input}
              accessibilityLabel={t('recovery.write')}
              placeholder={t('recovery.write')}
              placeholderTextColor={colors.steel}
              value={question}
              onChangeText={setQuestion}
              multiline
              maxLength={1000}
              style={styles.input}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('recovery.send')}
              aria-disabled={question.trim().length < 3 || ask.isPending}
              disabled={question.trim().length < 3 || ask.isPending}
              onPress={() => ask.mutate(question.trim())}
              style={styles.sendTarget}
            >
              <View
                style={[
                  styles.send,
                  question.trim().length < 3 && { backgroundColor: colors.steel },
                ]}
              >
                <Icon name="chevron" size={16} color={colors.white} />
              </View>
            </Pressable>
          </View>
          {ask.error ? <Problem text={errorMessage(ask.error, t)} /> : null}
          {ask.isSuccess ? (
            <Text variant="caption" color="green" accessibilityRole="alert">
              {t('recovery.asked', { doctor })}
            </Text>
          ) : null}
        </Card>
      </View>
      {plan.acknowledgedAt ? (
        <Confirmed at={plan.acknowledgedAt} doctor={doctor} reminder={!!checkUp} />
      ) : (
        <View style={styles.confirm}>
          <SectionTitle>{t('recovery.finished')}</SectionTitle>
          <Text color="steel">{t('recovery.finishedText', { doctor })}</Text>
          <Button
            title={t('recovery.understood')}
            loading={understood.isPending}
            onPress={() => understood.mutate()}
          />
          {understood.error ? <Problem text={errorMessage(understood.error, t)} /> : null}
        </View>
      )}
      <View style={{ gap: space.md }}>
        <View style={styles.pair}>
          <Button
            variant="secondary"
            title={t('recovery.askDoctor')}
            style={styles.half}
            onPress={() => write()}
          />
          <Button
            variant="secondary"
            title={t('recovery.pdf')}
            loading={pdf.isPending}
            style={styles.half}
            onPress={() => pdf.mutate()}
          />
        </View>
        {pdf.error ? <Problem text={t('recovery.pdfFailed')} /> : null}
      </View>
    </View>
  );
}

function Answers({ questions }: { questions: RecoveryPlan['questions'] }) {
  const { t } = useTranslation();
  const moment = useMoment();
  return questions.map(({ id, question, answer, answeredBy, answeredAt }) => (
    <View key={id} style={styles.answer}>
      <Text variant="label">{question}</Text>
      {answer && answeredAt ? (
        <>
          <Text>{answer}</Text>
          <Text variant="caption" color="steel">
            {t('recovery.answerBy', { name: answeredBy, at: moment(answeredAt) })}
          </Text>
        </>
      ) : (
        <Text variant="caption" color="steel">
          {t('recovery.waitingAnswer')}
        </Text>
      )}
    </View>
  ));
}

function Confirmed(props: { at: string; doctor: string; reminder: boolean }) {
  const { at, doctor, reminder } = props;
  const { t } = useTranslation();
  const moment = useMoment();
  return (
    <Card accessible style={styles.confirmed}>
      <View style={styles.tick}>
        <Icon name="check" size={20} color={colors.white} />
      </View>
      <View style={{ flex: 1, gap: space.xs }}>
        <Text variant="row">{t('recovery.confirmedTitle', { at: moment(at) })}</Text>
        <Text variant="caption" color="steel">
          {reminder ? t('recovery.confirmedText') : t('recovery.confirmedNoCheck', { doctor })}
        </Text>
      </View>
    </Card>
  );
}

const Problem = ({ text }: { text: string }) => (
  <Text variant="caption" color="red" accessibilityRole="alert">
    {text}
  </Text>
);

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  pair: { flexDirection: 'row', gap: space.md },
  half: { flex: 1, paddingHorizontal: space.sm },
  urgent: {
    backgroundColor: colors.redTint,
    borderRadius: radius.lg,
    padding: space.lg,
    gap: space.md,
  },
  bullet: { flexDirection: 'row', gap: space.md },
  dot: { width: 6, height: 6, borderRadius: 3, marginTop: space.sm, backgroundColor: colors.red },
  compose: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.field,
  },
  input: {
    flex: 1,
    minHeight: touchTarget,
    maxHeight: 140,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.navy,
  },
  sendTarget: {
    width: touchTarget,
    height: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  send: {
    width: 32,
    height: 32,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.blue,
  },
  answer: { gap: space.xs, backgroundColor: colors.bg, borderRadius: radius.md, padding: space.lg },
  confirm: {
    backgroundColor: colors.tint,
    borderRadius: radius.lg,
    padding: space.lg,
    gap: space.md,
  },
  confirmed: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  tick: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.green,
  },
  private: { flexDirection: 'row', gap: space.sm },
  privateText: { flex: 1 },
});
