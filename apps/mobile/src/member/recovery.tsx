import type { Recovery, RecoveryPlan } from '@sportex/shared';
import { nextDone } from '@sportex/shared';
import {
  Avatar,
  Button,
  Icon,
  Card,
  Text,
  colors,
  fonts,
  touchTarget,
  space,
  radius,
} from '@sportex/ui';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useClubTime } from '../lib/club-time';
import { initials } from '../lib/text';
import { dayOfPlan, progress, tasksDone } from './recovery-view';

const RING = 104;
const LINE = 10;

/** "Dr. Nour" for Dr. Nour Hassan. */
export const shortDoctor = (name: string) => name.split(/\s+/).slice(0, 2).join(' ');
/** "4 Dec, 8:15 PM" */
export function useMoment() {
  const club = useClubTime();
  return (at: string) => `${club.dayMonth(club.dayOf(at))}, ${club.time(at)}`;
}

function DayRing({ share, children }: { share: number; children: ReactNode }) {
  const r = (RING - LINE) / 2;
  const round = 2 * Math.PI * r;
  const circle = { cx: RING / 2, cy: RING / 2, r, strokeWidth: LINE, fill: 'none' };
  return (
    <View style={styles.ring}>
      <Svg width={RING} height={RING} style={StyleSheet.absoluteFill}>
        <Circle {...circle} stroke="rgba(255, 255, 255, 0.16)" />
        {share > 0 ? (
          <Circle
            {...circle}
            stroke={colors.lime}
            strokeLinecap="round"
            strokeDasharray={`${round * share} ${round}`}
            transform={`rotate(-90 ${RING / 2} ${RING / 2})`}
          />
        ) : null}
      </Svg>
      {children}
    </View>
  );
}

export function StatusCard({ data, plan }: { data: Recovery; plan: RecoveryPlan }) {
  const { t } = useTranslation();
  const club = useClubTime();
  const moment = useMoment();
  const { day, total, share, step, weeksLeft } = progress(plan, data.today);
  const title = plan.sections.roadmap[step]?.title ?? plan.title;
  const { checkUp } = plan.sections;
  const back = plan.returnOn && club.dayMonth(plan.returnOn);
  const check = checkUp && club.dayMonth(club.dayOf(checkUp.at));
  const cleared = data.clearance.status === 'CLEARED';
  return (
    <View style={styles.status}>
      <View style={[styles.chip, cleared && { backgroundColor: colors.limeTint }]}>
        <View style={[styles.dot, cleared && { backgroundColor: colors.limeDark }]} />
        <Text variant="chip" color={cleared ? 'limeDark' : 'amber'}>
          {t(`recovery.${cleared ? 'cleared' : step === 0 ? 'resting' : 'recovering'}`)}
        </Text>
      </View>
      <View style={styles.statusRow}>
        <DayRing share={share}>
          <Text variant="title" color="white">
            {t('recovery.day', { day })}
          </Text>
          {total ? (
            <Text variant="caption" color="mist">
              {t('recovery.of', { total })}
            </Text>
          ) : null}
        </DayRing>
        <View style={{ flex: 1, gap: space.sm }}>
          <Text variant="title" color="white" accessibilityRole="header">
            {weeksLeft === null ? title : t('recovery.headline', { step: title, count: weeksLeft })}
          </Text>
          {back || check ? (
            <Text color="mist">
              {back && check
                ? t('recovery.returnCheck', { date: back, checkUp: check })
                : back
                  ? t('recovery.return', { date: back })
                  : t('recovery.afterCheck', { checkUp: check })}
            </Text>
          ) : null}
        </View>
      </View>
      {data.doctor ? (
        <View style={styles.doctor}>
          <Avatar
            size={32}
            tone="blue"
            initials={initials(data.doctor.fullName.replace(/^Dr\.?\s+/, ''))}
          />
          <View style={{ flex: 1, gap: space.xs }}>
            <Text variant="label" color="white">
              {data.doctor.fullName} • {data.doctor.title ?? t('recovery.medicalTeam')}
            </Text>
            <Text variant="caption" color="mist">
              {plan.acknowledgedAt
                ? t('recovery.confirmed', { at: moment(plan.acknowledgedAt) })
                : `${t('recovery.sent', { at: moment(plan.sentAt) })} • ${t('recovery.new')}`}
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

export function TodayCard(props: {
  today: string;
  plan: RecoveryPlan;
  onTask: (index: number, done: number) => void;
}) {
  const { today, plan, onTask } = props;
  const { t } = useTranslation();
  const club = useClubTime();
  const { treatment } = plan.sections;
  const done = tasksDone(plan);
  return (
    <Card style={{ gap: space.lg }}>
      <View style={styles.between}>
        <Text variant="cardTitle" accessibilityRole="header">
          {t('recovery.today', { date: club.dayLabel(today) })}
        </Text>
        <Text variant="label" color="ink">
          {t('recovery.done', { done, total: treatment.length })}
        </Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.bar, { width: `${(done / treatment.length) * 100}%` }]} />
      </View>
      <View>
        {treatment.map((task, index) => {
          const count = task.timesPerDay ?? 1;
          const times = plan.done[index] ?? 0;
          const locked = !!task.unlocksOn && task.unlocksOn > today;
          const full = times >= count;
          const note = locked
            ? t('recovery.unlocks', {
                day: dayOfPlan(plan.startsOn, task.unlocksOn as string),
                date: club.dayMonth(task.unlocksOn as string),
              })
            : count > 1
              ? [task.note, t('recovery.times', { count, done: times })].filter(Boolean).join(', ')
              : task.note;
          return (
            <Pressable
              key={index}
              accessibilityRole="checkbox"
              accessibilityLabel={[task.title, note].filter(Boolean).join('. ')}
              aria-checked={full ? true : times > 0 ? 'mixed' : false}
              aria-disabled={locked}
              disabled={locked}
              onPress={() => onTask(index, nextDone(task, times))}
              style={styles.task}
            >
              <View style={[styles.box, full && styles.boxOn, locked && styles.boxLocked]}>
                {locked ? (
                  <Icon name="lock" size={14} />
                ) : full ? (
                  <Icon name="check" size={16} color={colors.white} />
                ) : null}
              </View>
              <View style={{ flex: 1, gap: space.xs }}>
                <Text variant="row" color={locked ? 'steel' : 'navy'} style={styles.taskTitle}>
                  {task.title}
                </Text>
                {note ? (
                  <Text variant="caption" color="steel">
                    {note}
                  </Text>
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </View>
    </Card>
  );
}

export function Roadmap({ plan, today }: { plan: RecoveryPlan; today: string }) {
  const { t } = useTranslation();
  const club = useClubTime();
  const { step } = progress(plan, today);
  const dates = ({ from, to }: { from: string; to?: string }) => {
    if (!to) return t('recovery.from', { date: club.dayMonth(from) });
    const start = from.slice(0, 7) === to.slice(0, 7) ? club.dayNumber(from) : club.dayMonth(from);
    return t('recovery.range', { from: start, to: club.dayMonth(to) });
  };
  return (
    <View style={{ gap: space.md }}>
      <SectionTitle>{t('recovery.roadmap')}</SectionTitle>
      <View style={styles.steps}>
        {plan.sections.roadmap.map((item, index) => {
          const now = index === step;
          return (
            <View
              key={index}
              accessible
              accessibilityLabel={`${index + 1}. ${item.title}, ${dates(item)}${now ? `, ${t('recovery.now')}` : ''}`}
              style={[styles.step, now && styles.stepOn]}
            >
              <View style={[styles.number, now && { backgroundColor: colors.lime }]}>
                <Text variant="chip" color="navy">
                  {index + 1}
                </Text>
              </View>
              <Text variant="label" color={now ? 'white' : 'navy'}>
                {item.title}
              </Text>
              <Text variant="caption" color={now ? 'white' : 'steel'}>
                {dates(item)}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

export function Findings({ plan }: { plan: RecoveryPlan }) {
  const { t } = useTranslation();
  const club = useClubTime();
  const on = (at: string) => club.dayMonth(club.dayOf(at));
  const severity = plan.severity;
  const facts = [
    ['diagnosis', plan.diagnosis],
    ['severity', severity && t(`recovery.severity.${severity}`, { defaultValue: severity })],
    [
      'happened',
      plan.happened &&
        [plan.happened.during, on(plan.happened.at)].filter((part) => !!part).join(', '),
    ],
    ['checked', on(plan.checkedAt)],
  ] as const;
  return (
    <Card style={{ gap: space.md }}>
      <SectionTitle>{t('recovery.found')}</SectionTitle>
      <View style={styles.simple}>
        <Text variant="chip" color="ink">
          {t('recovery.simple')}
        </Text>
        <Text>{plan.summary}</Text>
      </View>
      <View>
        {facts.map(([key, value], index) =>
          value ? (
            <View
              key={key}
              accessible
              accessibilityLabel={`${t(`recovery.facts.${key}`)}: ${value}`}
              style={[styles.fact, index > 0 && styles.line]}
            >
              <Text variant="label" color="steel">
                {t(`recovery.facts.${key}`)}
              </Text>
              <Text variant="label" style={styles.value}>
                {value}
              </Text>
            </View>
          ) : null,
        )}
      </View>
    </Card>
  );
}

export function Advice({ title, lines, good }: { title: string; lines: string[]; good: boolean }) {
  const color = good ? colors.green : colors.red;
  return (
    <Card style={{ gap: space.md }}>
      <Text variant="cardTitle" color={good ? 'green' : 'red'} accessibilityRole="header">
        {title}
      </Text>
      {lines.map((line, index) => (
        <View key={index} accessible style={styles.advice}>
          {good ? (
            <Icon name="check" size={18} color={color} />
          ) : (
            <Text variant="chip" color="red" style={styles.cross}>
              ✕
            </Text>
          )}
          <Text style={{ flex: 1 }}>{line}</Text>
        </View>
      ))}
    </Card>
  );
}

export function CheckUp(props: {
  doctor: string;
  checkUp: NonNullable<RecoveryPlan['sections']['checkUp']>;
  onCalendar: () => void;
  onChange: () => void;
}) {
  const { doctor, checkUp, onCalendar, onChange } = props;
  const { t } = useTranslation();
  const club = useClubTime();
  const day = club.dayOf(checkUp.at);
  return (
    <Card style={{ gap: space.md }}>
      <View style={styles.check}>
        <View accessible accessibilityLabel={club.dayLabel(day, 'long')} style={styles.date}>
          <Text variant="chip" color="ink">
            {club.month(day)}
          </Text>
          <Text variant="title">{club.dayNumber(day)}</Text>
        </View>
        <View style={{ flex: 1, gap: space.xs }}>
          <Text variant="row" accessibilityRole="header">
            {t('recovery.checkUp', { doctor })}
          </Text>
          <Text variant="caption" color="steel">
            {[club.weekday(day), club.time(checkUp.at), checkUp.place].join(' • ')}
          </Text>
        </View>
      </View>
      {checkUp.note ? <Text color="steel">{checkUp.note}</Text> : null}
      <View style={styles.pair}>
        <Button title={t('recovery.addCalendar')} style={styles.half} onPress={onCalendar} />
        <Button
          variant="secondary"
          title={t('recovery.changeTime')}
          style={styles.half}
          onPress={onChange}
        />
      </View>
    </Card>
  );
}

export function Past({ past }: { past: Recovery['past'] }) {
  const { t } = useTranslation();
  const club = useClubTime();
  if (past.length === 0) return null;
  return (
    <View style={{ gap: space.md }}>
      <SectionTitle>{t('recovery.past')}</SectionTitle>
      {past.map((item) => {
        const opened = club.dayOf(item.openedAt);
        return (
          <Card key={item.id} accessible style={styles.past}>
            <View style={{ flex: 1, gap: space.xs }}>
              <Text variant="row">{item.diagnosis}</Text>
              <Text variant="caption" color="steel">
                {t('recovery.pastBy', {
                  doctor: item.doctor,
                  date: `${club.month(opened)} ${opened.slice(0, 4)}`,
                })}
              </Text>
            </View>
            <View style={styles.pastChip}>
              <Text variant="chip" color="green">
                {t('recovery.pastCleared', { date: club.dayMonth(club.dayOf(item.closedAt)) })}
              </Text>
            </View>
          </Card>
        );
      })}
    </View>
  );
}

export function SectionTitle({ children }: { children: string }) {
  return (
    <Text variant="cardTitle" accessibilityRole="header">
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  status: {
    backgroundColor: colors.navy,
    borderRadius: radius.lg,
    padding: space.lg,
    gap: space.lg,
  },
  chip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: 28,
    borderRadius: radius.sm,
    paddingHorizontal: space.md,
    backgroundColor: colors.amberTint,
  },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.amber },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  ring: { width: RING, height: RING, alignItems: 'center', justifyContent: 'center' },
  doctor: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    borderRadius: radius.md,
    padding: space.md,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  between: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.bg, overflow: 'hidden' },
  bar: { height: 8, borderRadius: 4, backgroundColor: colors.blue },
  task: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: touchTarget,
    paddingVertical: space.md,
  },
  taskTitle: { fontFamily: fonts.medium },
  box: {
    width: 26,
    height: 26,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.toggleOff,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxOn: { backgroundColor: colors.blue, borderColor: colors.blue },
  boxLocked: { backgroundColor: colors.bg, borderColor: colors.border },
  steps: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  step: {
    flexGrow: 1,
    flexBasis: 100,
    gap: space.sm,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.md,
    backgroundColor: colors.white,
  },
  stepOn: { backgroundColor: colors.ink, borderColor: colors.ink },
  number: {
    width: 24,
    height: 24,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.tint,
  },
  simple: {
    backgroundColor: colors.tint,
    borderRadius: radius.md,
    padding: space.lg,
    gap: space.sm,
  },
  fact: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: space.lg,
    paddingVertical: space.md,
  },
  line: { borderTopWidth: 1, borderTopColor: colors.border },
  value: { flexShrink: 1, textAlign: 'right' },
  advice: { flexDirection: 'row', gap: space.md, alignItems: 'flex-start' },
  cross: { width: 18, textAlign: 'center' },
  check: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  date: {
    width: 56,
    height: 60,
    borderRadius: radius.md,
    backgroundColor: colors.tint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pair: { flexDirection: 'row', gap: space.md },
  half: { flex: 1, paddingHorizontal: space.sm },
  past: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg },
  pastChip: {
    borderRadius: radius.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    backgroundColor: colors.greenTint,
  },
});
