import {
  ApiError,
  statsSchema,
  type CoachPlayer,
  type PlayerRating,
  type PlayerStats,
  type RatedSession,
  type SaveAnalyticsInput,
} from '@sportex/shared';
import {
  ActionBar,
  Avatar,
  Button,
  IconTile,
  Card,
  StatTile,
  SuccessScreen,
  Text,
  TextArea,
  colors,
  radius,
  space,
} from '@sportex/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { api } from '../../../../../src/auth/session';
import { NumberField, ShotField } from '../../../../../src/coach/NumberField';
import { PickerSheet } from '../../../../../src/coach/PickerSheet';
import { PlayerStatus } from '../../../../../src/coach/PlayerStatus';
import { versus } from '../../../../../src/coach/match-text';
import { useClubTime } from '../../../../../src/lib/club-time';
import { errorMessage } from '../../../../../src/lib/error-message';
import { confirmed } from '../../../../../src/lib/feedback';
import { queries } from '../../../../../src/lib/queries';
import { dots, firstName, initials } from '../../../../../src/lib/text';
import { outcome } from '../../../../../src/member/ResultMark';
import { QueryView, Screen } from '../../../../../src/ui/Screen';
import { Section, TextLink } from '../../../../../src/ui/Section';

const simple = [
  ['minutes', 'points', 'rebounds'],
  ['assists', 'steals', 'turnovers'],
] as const;
const shots = [
  { key: 'fieldGoals', made: 'fieldGoalsMade', tried: 'fieldGoalsTried' },
  { key: 'threes', made: 'threesMade', tried: 'threesTried' },
  { key: 'freeThrows', made: 'freeThrowsMade', tried: 'freeThrowsTried' },
] as const;
const ratings = ['effort', 'skill', 'teamwork'] as const;
const fields = [...simple.flat(), ...shots.flatMap(({ made, tried }) => [made, tried])];

/** What is in the fields for one match or session. Only changes are kept here. */
interface Draft {
  stats: Partial<Record<keyof PlayerStats, string>>;
  rating: Partial<PlayerRating>;
}
const untouched: Draft = { stats: {}, rating: {} };

/** The part of a draft to send, or the reason why it can't be sent yet. */
function changesOf(rated: RatedSession | undefined, draft: Draft) {
  const input: Pick<SaveAnalyticsInput, 'stats' | 'rating'> = {};
  if (!rated) return { input };
  if (Object.keys(draft.stats).length) {
    const filled = Object.fromEntries(
      fields.map((field) => [field, Number(draft.stats[field] ?? rated.stats?.[field] ?? 0)]),
    );
    const checked = statsSchema.safeParse(filled);
    if (!checked.success) return { input, problem: 'shots' as const };
    if (fields.some((field) => checked.data[field] !== rated.stats?.[field]))
      input.stats = checked.data;
  }
  if (Object.keys(draft.rating).length) {
    const { effort, skill, teamwork } = { ...rated.rating, ...draft.rating };
    if (!effort || !skill || !teamwork) return { input, problem: 'rateAll' as const };
    input.rating = { effort, skill, teamwork };
  }
  return { input };
}

export default function Player() {
  const { playerId } = useLocalSearchParams<{ playerId: string }>();
  const { t } = useTranslation();
  const club = useClubTime();
  const client = useQueryClient();
  const player = useQuery(queries.coach.player(playerId));
  const [chosen, setChosen] = useState<string>();
  const [choosing, setChoosing] = useState(false);
  const [draft, setDraft] = useState(untouched);
  const [comment, setComment] = useState('');
  const data = player.data;
  const rated = data?.rateable.find(({ sessionId }) => sessionId === chosen) ?? data?.rateable[0];
  const save = useMutation({
    mutationFn: (input: SaveAnalyticsInput) => api.coach.saveAnalytics(playerId, input),
    onSuccess: () => {
      confirmed();
      return client.invalidateQueries({ queryKey: ['coach'] });
    },
  });
  const about = (session: RatedSession) =>
    session.match ? versus(session.match, t) : session.title;

  if (save.data) {
    const saved = data?.rateable.find(({ sessionId }) => sessionId === save.variables.sessionId);
    return (
      <SuccessScreen
        title={t('coach.player.saved')}
        subtitle={t('coach.player.savedText')}
        card={
          saved && {
            title: dots(about(saved), club.dayMonth(club.dayOf(saved.startsAt))),
            details: t(saved.match ? 'coach.player.savedStats' : 'coach.player.savedSession'),
          }
        }
        primary={{
          label: t('coach.player.back'),
          onPress: () => router.dismissTo('/coach/players'),
        }}
      />
    );
  }

  const edit = (next: Draft) => {
    setDraft(next);
    save.reset();
  };
  const { input, problem } = changesOf(rated, draft);
  const body = comment.trim();
  const ready = !problem && !!rated && (!!input.stats || !!input.rating || !!body);
  const failure =
    problem === 'shots'
      ? t('coach.player.shots')
      : problem === 'rateAll'
        ? t('coach.player.rateAll')
        : save.error instanceof ApiError && save.error.code === 'VALIDATION_FAILED'
          ? t('coach.player.tooMany', { score: rated?.match?.scoreFor })
          : save.error && errorMessage(save.error, t);
  return (
    <Screen
      title={data?.name ?? t('coach.player.plain')}
      subtitle={
        data && dots(data.shirtNo !== null && `#${data.shirtNo}`, data.position, data.team.name)
      }
      onRefresh={player.refetch}
      footer={
        rated ? (
          <ActionBar>
            {failure ? (
              <Text variant="caption" color="red" accessibilityRole="alert">
                {failure}
              </Text>
            ) : null}
            <Button
              title={t('coach.player.save')}
              disabled={!ready}
              loading={save.isPending}
              onPress={() =>
                save.mutate({
                  sessionId: rated.sessionId,
                  ...input,
                  ...(body && { comment: body }),
                })
              }
            />
          </ActionBar>
        ) : undefined
      }
    >
      <QueryView query={player}>
        {(loaded) => (
          <>
            <Profile player={loaded} />
            <Section
              size="heading"
              title={t('coach.player.analytics')}
              note={rated?.match ? t('coach.player.tap') : undefined}
            >
              <Card style={{ gap: space.lg, padding: space.lg }}>
                {rated ? (
                  <>
                    <View style={styles.match}>
                      <View style={{ flex: 1 }}>
                        <Text variant="row">
                          {dots(about(rated), club.dayLabel(club.dayOf(rated.startsAt)))}
                        </Text>
                        {rated.match ? (
                          <Text
                            variant="caption"
                            color={
                              outcome(rated.match) === 'won'
                                ? 'green'
                                : outcome(rated.match) === 'lost'
                                  ? 'red'
                                  : 'steel'
                            }
                          >
                            {dots(
                              `${t(`result.${outcome(rated.match)}`)} ${rated.match.scoreFor}–${rated.match.scoreAgainst}`,
                              t(`venue.${rated.match.venue}`),
                            )}
                          </Text>
                        ) : (
                          <Text variant="caption" color="steel">
                            {club.time(rated.startsAt)}
                          </Text>
                        )}
                      </View>
                      {loaded.rateable.length > 1 ? (
                        <TextLink
                          label={t('coach.player.change')}
                          hint={`${t('coach.player.change')}: ${t('coach.player.chooseTitle')}`}
                          onPress={() => setChoosing(true)}
                        />
                      ) : null}
                    </View>
                    {rated.match ? <Numbers rated={rated} draft={draft} onChange={edit} /> : null}
                    <Stars rated={rated} draft={draft} onChange={edit} />
                  </>
                ) : (
                  <Text color="steel">{t('coach.player.none')}</Text>
                )}
              </Card>
            </Section>
            {rated ? (
              <Section
                size="heading"
                title={t('coach.player.comment', { name: firstName(loaded.name) })}
              >
                <TextArea
                  hideLabel
                  label={t('coach.player.comment', { name: firstName(loaded.name) })}
                  placeholder={t('coach.player.commentPlaceholder')}
                  value={comment}
                  onChangeText={(text) => {
                    setComment(text);
                    save.reset();
                  }}
                  maxLength={1000}
                />
                <Text variant="caption" color="steel">
                  {t('coach.player.commentText', { name: firstName(loaded.name) })}
                </Text>
                {loaded.lastComment ? (
                  <View style={styles.earlier}>
                    <Text variant="caption" color="steel">
                      {dots(
                        t('coach.player.earlier'),
                        club.dayMonth(club.dayOf(loaded.lastComment.createdAt)),
                      )}
                    </Text>
                    <Text>“{loaded.lastComment.body}”</Text>
                  </View>
                ) : null}
              </Section>
            ) : null}
            <Health player={loaded} />
            <PickerSheet
              visible={choosing}
              title={t('coach.player.chooseTitle')}
              options={loaded.rateable.map((session) => ({
                key: session.sessionId,
                title: about(session),
                details: dots(
                  club.dayLabel(club.dayOf(session.startsAt)),
                  session.match &&
                    `${t(`result.${outcome(session.match)}`)} ${session.match.scoreFor}–${session.match.scoreAgainst}`,
                ),
              }))}
              selected={rated?.sessionId}
              onSelect={(id) => {
                setChosen(id);
                edit(untouched);
              }}
              onClose={() => setChoosing(false)}
            />
          </>
        )}
      </QueryView>
    </Screen>
  );
}

const percent = (value: number | null) => (value === null ? '–' : `${value}%`);

function Profile({ player }: { player: CoachPlayer }) {
  const { t } = useTranslation();
  return (
    <Card style={{ gap: space.lg, padding: space.lg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <Avatar
          initials={initials(player.name)}
          size={56}
          ring={player.health.status === 'MEDICAL_HOLD' ? 'red' : 'lime'}
        />
        <View style={{ gap: space.sm, alignItems: 'flex-start' }}>
          <Text variant="row">
            {player.shirtNo === null
              ? t('coach.player.plain')
              : t('coach.player.number', { number: player.shirtNo })}
          </Text>
          <PlayerStatus status={player.health.status} />
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <StatTile value={percent(player.attendancePercent)} label={t('coach.player.attendance')} />
        <StatTile value={percent(player.averageRating)} label={t('coach.player.rating')} />
        <StatTile value={`${player.sessions}`} label={t('coach.player.sessions')} />
      </View>
    </Card>
  );
}

interface EditProps {
  rated: RatedSession;
  draft: Draft;
  onChange: (draft: Draft) => void;
}

function Numbers({ rated, draft, onChange }: EditProps) {
  const { t } = useTranslation();
  const field = (key: keyof PlayerStats, label: string) => ({
    label,
    value: draft.stats[key] ?? `${rated.stats?.[key] ?? ''}`,
    onChange: (value: string) => onChange({ ...draft, stats: { ...draft.stats, [key]: value } }),
  });
  return (
    <>
      {simple.map((row) => (
        <View key={row[0]} style={styles.fields}>
          {row.map((key) => {
            const name = t(`coach.player.${key}`);
            return <NumberField key={key} caption={name} {...field(key, name)} />;
          })}
        </View>
      ))}
      <View style={styles.divider} />
      <Text variant="row" accessibilityRole="header">
        {t('coach.player.shooting')}
      </Text>
      <View style={styles.fields}>
        {shots.map(({ key, made, tried }) => {
          const shot = t(`coach.player.${key}`);
          return (
            <ShotField
              key={key}
              caption={shot}
              made={field(made, t('coach.player.made', { shot }))}
              tried={field(tried, t('coach.player.tried', { shot }))}
            />
          );
        })}
      </View>
      <View style={styles.divider} />
    </>
  );
}

function Stars({ rated, draft, onChange }: EditProps) {
  const { t } = useTranslation();
  return (
    <View>
      <Text variant="row" accessibilityRole="header">
        {t('coach.player.coachRating')}
      </Text>
      {ratings.map((key) => {
        const name = t(`coach.player.${key}`);
        const value = draft.rating[key] ?? rated.rating?.[key] ?? 0;
        return (
          <View key={key} style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={{ flex: 1 }}>{name}</Text>
            <View
              accessibilityRole="radiogroup"
              accessibilityLabel={name}
              style={{ flexDirection: 'row' }}
            >
              {[1, 2, 3, 4, 5].map((count) => (
                <Pressable
                  key={count}
                  accessibilityRole="radio"
                  accessibilityLabel={t('coach.player.rate', { name, count })}
                  aria-checked={count === value}
                  onPress={() => onChange({ ...draft, rating: { ...draft.rating, [key]: count } })}
                  style={styles.star}
                >
                  <View style={[styles.dot, count <= value && styles.dotOn]} />
                </Pressable>
              ))}
            </View>
            <Text variant="label" style={styles.outOf}>
              {value ? `${value}/5` : '–'}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

function Health({ player }: { player: CoachPlayer }) {
  const { t } = useTranslation();
  const club = useClubTime();
  const { status, since, doctor } = player.health;
  const held = status === 'MEDICAL_HOLD';
  const date = since ? club.dayMonth(club.dayOf(since)) : '';
  const name = firstName(player.name);
  return (
    <Section size="heading" title={t('coach.player.health')}>
      <Card style={{ gap: space.md, padding: space.lg }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <IconTile name={held ? 'alert' : 'heart'} tone={held ? 'red' : 'lime'} />
          <View style={{ flex: 1 }}>
            <Text variant="row">{t(`coach.status.${status}`)}</Text>
            <Text variant="caption" color="steel">
              {held
                ? t(doctor ? 'coach.player.holdText' : 'coach.player.holdPlain', {
                    doctor,
                    date,
                    name,
                  })
                : since
                  ? t('coach.player.lastCheck', { date })
                  : t('coach.player.noCheck')}
            </Text>
          </View>
        </View>
        {held ? null : (
          <Button
            variant="alarmOutline"
            icon="alert"
            title={t('coach.player.report')}
            onPress={() =>
              router.push({
                pathname: '/coach/players/[playerId]/injury',
                params: { playerId: player.id },
              })
            }
          />
        )}
      </Card>
    </Section>
  );
}

const styles = StyleSheet.create({
  match: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    borderRadius: radius.md,
    backgroundColor: colors.bg,
  },
  fields: { flexDirection: 'row', gap: space.md },
  divider: { height: 1, backgroundColor: colors.border },
  star: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 18, height: 18, borderRadius: radius.sm, backgroundColor: colors.silver },
  dotOn: { backgroundColor: colors.blue },
  outOf: { width: 28, textAlign: 'right' },
  earlier: {
    gap: space.xs,
    padding: space.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
});
