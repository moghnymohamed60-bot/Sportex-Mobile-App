import {
  recordResultSchema,
  type CoachMatch,
  type RecordResultInput,
  type ResultSaved,
} from '@sportex/shared';
import {
  ActionBar,
  Avatar,
  Badge,
  BottomSheet,
  Button,
  ConfirmSheet,
  Icon,
  Panel,
  SuccessScreen,
  Text,
  TextArea,
  colors,
} from '@sportex/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { api } from '../../../../src/auth/session';
import { NumberField } from '../../../../src/coach/NumberField';
import { PickerSheet } from '../../../../src/coach/PickerSheet';
import { matchLine, recordOf } from '../../../../src/coach/match-text';
import { useClubTime } from '../../../../src/lib/club-time';
import { errorMessage } from '../../../../src/lib/error-message';
import { queries } from '../../../../src/lib/queries';
import { dots, initials } from '../../../../src/lib/text';
import { outcome } from '../../../../src/member/ResultMark';
import { QueryView, Screen } from '../../../../src/ui/Screen';
import { Section } from '../../../../src/ui/Section';

export default function RecordResult() {
  const { matchId } = useLocalSearchParams<{ matchId: string }>();
  const { t } = useTranslation();
  const client = useQueryClient();
  const match = useQuery(queries.coach.match(matchId));
  const save = useMutation({
    mutationFn: (input: RecordResultInput) => api.coach.recordResult(matchId, input),
    onSuccess: () => client.invalidateQueries({ queryKey: ['coach'] }),
  });
  if (save.data) return <Saved result={save.data} />;
  // Waits for the answer of the server, so that a correction starts from the latest numbers.
  if (match.data && match.isFetchedAfterMount)
    return (
      <Form
        data={match.data}
        saving={save.isPending}
        error={save.error ? errorMessage(save.error, t) : undefined}
        onSave={(input) => save.mutate(input)}
      />
    );
  return (
    <Screen title={t('coach.record.title')}>
      <QueryView query={{ ...match, data: undefined }}>{() => null}</QueryView>
    </Screen>
  );
}

function Form(props: {
  data: CoachMatch;
  saving: boolean;
  error?: string;
  onSave: (input: RecordResultInput) => void;
}) {
  const { data, saving, error, onSave } = props;
  const { match, players, rule } = data;
  const { t } = useTranslation();
  const club = useClubTime();
  const [ours, setOurs] = useState(`${match.scoreFor ?? ''}`);
  const [theirs, setTheirs] = useState(`${match.scoreAgainst ?? ''}`);
  const [scorers, setScorers] = useState(data.scorers);
  const [best, setBest] = useState(data.playerOfMatchId);
  const [note, setNote] = useState(data.note ?? '');
  const [sheet, setSheet] = useState<'best' | 'early' | { scorer: string | null }>();
  const nameOf = (id: string | null) => players.find((player) => player.id === id);

  const scored = ours !== '' && theirs !== '';
  const input = {
    scoreFor: Number(ours),
    scoreAgainst: Number(theirs),
    scorers,
    ...(best && { playerOfMatchId: best }),
    ...(note.trim() && { note: note.trim() }),
  };
  const sum = scorers.reduce((total, scorer) => total + scorer.points, 0);
  const tooMany = scored && sum > input.scoreFor;
  const valid = scored && recordResultSchema.safeParse(input).success;
  const how = outcome(input);
  const gain = rule && rule[({ won: 'win', drawn: 'draw', lost: 'loss' } as const)[how]];
  const send = () =>
    match.scoreFor === null && match.startsAt > data.now ? setSheet('early') : onSave(input);
  const message = tooMany ? t('coach.record.tooMany', { sum, score: input.scoreFor }) : error;
  const sides = [
    {
      key: 'own',
      short: match.teamShort,
      name: t('standings.ourTeam'),
      tone: 'blue',
      value: ours,
      onChange: setOurs,
    },
    {
      key: 'other',
      short: match.opponentShort,
      name: match.opponent,
      tone: 'red',
      value: theirs,
      onChange: setTheirs,
    },
  ] as const;
  return (
    <Screen
      title={t('coach.record.title')}
      subtitle={matchLine(match, club, t)}
      footer={
        <ActionBar>
          {message ? (
            <Text variant="caption" color="red" accessibilityRole="alert">
              {message}
            </Text>
          ) : null}
          <Button
            size="bar"
            title={t('coach.record.save')}
            disabled={!valid}
            loading={saving}
            onPress={send}
          />
        </ActionBar>
      }
    >
      <Panel style={{ gap: 14, padding: 18, alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          {sides.map(({ key, short, name, tone, value, onChange }, index) => (
            <View key={key} style={styles.side}>
              <Avatar initials={short} tone={tone} />
              <Text variant="caption" color="steel" style={{ fontSize: 13 }}>
                {name}
              </Text>
              <View style={{ flexDirection: 'row', alignSelf: 'stretch' }}>
                <NumberField
                  large
                  label={t('coach.record.score', { team: name })}
                  value={value}
                  onChange={onChange}
                />
              </View>
              {index === 0 ? (
                <Text variant="title" color="steel" style={styles.dash}>
                  –
                </Text>
              ) : null}
            </View>
          ))}
        </View>
        {scored ? (
          <View accessibilityLiveRegion="polite">
            <Badge
              tone={how === 'won' ? 'success' : how === 'lost' ? 'danger' : 'info'}
              label={dots(
                t(`coach.record.${({ won: 'win', drawn: 'draw', lost: 'loss' } as const)[how]}`),
                gain !== null && t('coach.record.gain', { count: gain }),
              )}
            />
          </View>
        ) : null}
      </Panel>
      <Section size="heading" title={t('coach.record.scorers')}>
        <Panel style={{ paddingHorizontal: 18, paddingVertical: 4 }}>
          {[...scorers]
            .sort((a, b) => b.points - a.points)
            .map((scorer) => {
              const player = nameOf(scorer.playerId);
              if (!player) return null;
              const points = t('standings.pts', { count: scorer.points });
              return (
                <Pressable
                  key={scorer.playerId}
                  accessibilityRole="button"
                  accessibilityLabel={`${player.name}, ${points}`}
                  onPress={() => setSheet({ scorer: scorer.playerId })}
                  style={({ pressed }) => [styles.scorer, pressed && { opacity: 0.6 }]}
                >
                  <Avatar initials={initials(player.name)} size={36} />
                  <View style={{ flex: 1 }}>
                    <Text variant="row" style={{ fontSize: 14 }}>
                      {player.name}
                    </Text>
                    {player.shirtNo === null ? null : (
                      <Text variant="caption" color="steel">
                        #{player.shirtNo}
                      </Text>
                    )}
                  </View>
                  <Text variant="row" style={{ fontFamily: 'Cairo_700Bold' }}>
                    {points}
                  </Text>
                </Pressable>
              );
            })}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('coach.record.addScorer')}
            onPress={() => setSheet({ scorer: null })}
            style={({ pressed }) => [styles.add, pressed && { opacity: 0.6 }]}
          >
            <Icon name="plus" size={20} color={colors.ink} />
            <Text variant="row" color="ink" style={{ fontSize: 14 }}>
              {t('coach.record.addScorer')}
            </Text>
          </Pressable>
        </Panel>
      </Section>
      <Section size="heading" title={t('coach.record.best')}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${t('coach.record.best')}, ${nameOf(best)?.name ?? t('coach.record.chooseBest')}`}
          onPress={() => setSheet('best')}
        >
          <Panel style={styles.best}>
            <Icon name="star" size={22} color={colors.amber} />
            <Text variant="row" color={best ? 'navy' : 'steel'} style={{ flex: 1 }}>
              {nameOf(best)?.name ?? t('coach.record.chooseBest')}
            </Text>
            <Icon name="chevron" size={20} />
          </Panel>
        </Pressable>
      </Section>
      <Section size="heading" title={t('coach.record.note')}>
        <TextArea
          hideLabel
          label={t('coach.record.note')}
          placeholder={t('coach.record.notePlaceholder')}
          value={note}
          onChangeText={setNote}
          maxLength={500}
        />
      </Section>
      {typeof sheet === 'object' ? (
        <ScorerSheet
          players={players.filter(
            ({ id }) => id === sheet.scorer || !scorers.some(({ playerId }) => playerId === id),
          )}
          scorer={scorers.find(({ playerId }) => playerId === sheet.scorer)}
          onClose={() => setSheet(undefined)}
          onChange={(playerId, points) => {
            const others = scorers.filter((scorer) => scorer.playerId !== playerId);
            setScorers(points ? [...others, { playerId, points }] : others);
            setSheet(undefined);
          }}
        />
      ) : null}
      <PickerSheet
        visible={sheet === 'best'}
        title={t('coach.record.best')}
        options={[
          { key: '', title: t('coach.record.nobody') },
          ...players.map(({ id, name, shirtNo }) => ({
            key: id,
            title: name,
            ...(shirtNo !== null && { details: `#${shirtNo}` }),
          })),
        ]}
        selected={best ?? ''}
        onSelect={(id) => setBest(id || null)}
        onClose={() => setSheet(undefined)}
      />
      <ConfirmSheet
        visible={sheet === 'early'}
        title={t('coach.record.earlyTitle')}
        message={t('coach.record.earlyText', {
          date: `${club.dayLabel(club.dayOf(match.startsAt))}, ${club.time(match.startsAt)}`,
        })}
        closeLabel={t('common.close')}
        keepLabel={t('coach.record.earlyNo')}
        confirmLabel={t('coach.record.earlyYes')}
        onKeep={() => setSheet(undefined)}
        onConfirm={() => {
          setSheet(undefined);
          onSave(input);
        }}
      />
    </Screen>
  );
}

/** Adds a scorer, or changes the points of one. */
function ScorerSheet(props: {
  players: CoachMatch['players'];
  scorer?: CoachMatch['scorers'][number];
  onChange: (playerId: string, points: number) => void;
  onClose: () => void;
}) {
  const { players, scorer, onChange, onClose } = props;
  const { t } = useTranslation();
  const [playerId, setPlayerId] = useState(scorer?.playerId);
  const [points, setPoints] = useState(`${scorer?.points ?? ''}`);
  const player = players.find(({ id }) => id === playerId);
  if (!player) {
    return (
      <PickerSheet
        visible
        title={t('coach.record.choosePlayer')}
        options={players.map(({ id, name, shirtNo }) => ({
          key: id,
          title: name,
          ...(shirtNo !== null && { details: `#${shirtNo}` }),
        }))}
        // Choosing leads on to the points, and closing leaves both.
        keepOpen
        onSelect={setPlayerId}
        onClose={onClose}
      />
    );
  }
  return (
    <BottomSheet visible onClose={onClose} closeLabel={t('common.close')} title={player.name}>
      <View style={{ flexDirection: 'row' }}>
        <NumberField
          autoFocus
          caption={t('coach.record.points')}
          label={t('coach.record.points')}
          value={points}
          onChange={setPoints}
        />
      </View>
      <Button
        title={t('common.done')}
        disabled={!Number(points) || Number(points) > 200}
        onPress={() => onChange(player.id, Number(points))}
      />
      {scorer ? (
        <Button
          variant="destructive"
          title={t('coach.record.remove')}
          onPress={() => onChange(player.id, 0)}
        />
      ) : null}
    </BottomSheet>
  );
}

function Saved({ result: { match, league } }: { result: ResultSaved }) {
  const { t } = useTranslation();
  return (
    <SuccessScreen
      title={t('coach.record.saved')}
      subtitle={t('coach.record.savedText')}
      card={{
        title: t('coach.record.outcome', {
          outcome: t(`result.${outcome(match)}`),
          score: `${match.scoreFor}–${match.scoreAgainst}`,
          opponent: match.opponent,
        }),
        details: dots(
          match.round && t('standings.round', { round: match.round }),
          league &&
            t('coach.record.now', {
              record: recordOf(league),
              points: t('coach.record.total', { count: league.points }),
            }),
        ),
      }}
      primary={{
        label: t('coach.record.back'),
        onPress: () => router.dismissTo('/coach/results'),
      }}
    />
  );
}

const styles = StyleSheet.create({
  side: { width: 128, alignItems: 'center', gap: 8 },
  dash: { position: 'absolute', end: -15, bottom: 16 },
  scorer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 60,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  add: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48 },
  best: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18 },
});
