import type { JoinOptions } from '@sportex/shared';
import {
  ActionBar,
  Button,
  Card,
  Checkbox,
  FilterChip,
  Icon,
  Text,
  colors,
  radius,
  space,
} from '@sportex/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { api } from '../../../../src/auth/session';
import { longDate } from '../../../../src/lib/dates';
import { errorMessage } from '../../../../src/lib/error-message';
import { confirmed } from '../../../../src/lib/feedback';
import { queries } from '../../../../src/lib/queries';
import { dots, firstName } from '../../../../src/lib/text';
import { Fact } from '../../../../src/ui/Fact';
import { QueryView, Screen } from '../../../../src/ui/Screen';

export default function ConfirmRoute() {
  const { team = '' } = useLocalSearchParams<{ sport: string; team: string }>();
  const { t } = useTranslation();
  const options = useQuery(queries.joinOptions(team));
  if (options.data) return <Confirm options={options.data} refetch={options.refetch} />;
  return (
    <Screen title={t('register.confirm')}>
      <QueryView query={options}>{() => null}</QueryView>
    </Screen>
  );
}

function Confirm({
  options: { sport, team, people },
  refetch,
}: {
  options: JoinOptions;
  refetch: () => Promise<unknown>;
}) {
  const { t } = useTranslation();
  const client = useQueryClient();
  const [chosen, setChosen] = useState(people[0]?.memberId);
  const [consent, setConsent] = useState(false);
  const person = people.find(({ memberId }) => memberId === chosen) ?? people[0];
  const send = useMutation({
    mutationFn: (memberId: string) =>
      api.registrations.create({ teamId: team.id, memberId, guardianConsent: consent }),
    onSuccess: (sent) => {
      confirmed();
      client.setQueryData(queries.registration(sent.id).queryKey, sent);
      void client.invalidateQueries({ queryKey: queries.sports.queryKey });
      void client.invalidateQueries({ queryKey: queries.notifications.queryKey });
      router.replace({ pathname: '/register/sent', params: { id: sent.id } });
    },
    // The team may have filled up a moment ago.
    onError: () => void refetch(),
  });
  if (!person) return null;

  const single = team.kind === 'PROGRAMME';
  const agree = person.state === 'NEEDS_CONSENT' && person.canConsent;
  const blocked = person.state !== 'OPEN' && !agree ? person.state : null;
  return (
    <Screen
      title={t('register.confirm')}
      onRefresh={refetch}
      footer={
        <ActionBar>
          {send.error ? (
            <Text variant="caption" color="red" accessibilityRole="alert">
              {errorMessage(send.error, t)}
            </Text>
          ) : null}
          <Button
            title={t(blocked ? `register.state.${blocked}.button` : 'register.send')}
            disabled={blocked !== null || (agree && !consent)}
            loading={send.isPending}
            onPress={() => send.mutate(person.memberId)}
          />
        </ActionBar>
      }
    >
      {people.length > 1 ? (
        <View style={{ gap: space.xs }}>
          <Text variant="label">{t('register.who')}</Text>
          <View style={styles.people}>
            {people.map((one) => (
              <FilterChip
                key={one.memberId}
                shape="pill"
                label={one.you ? t('register.you') : firstName(one.fullName)}
                selected={one === person}
                onPress={() => {
                  setChosen(one.memberId);
                  setConsent(false);
                  send.reset();
                }}
              />
            ))}
          </View>
        </View>
      ) : null}
      <View style={{ gap: space.md }}>
        <Card style={{ gap: space.md }}>
          <Text variant="title" accessibilityRole="header">
            {single ? sport.name : dots(sport.name, team.name)}
          </Text>
          <Text variant="caption" color="ink">
            {dots(
              t(sport.category === 'TEAM' ? 'register.kindTeam' : 'register.kindIndividual'),
              single && t('register.kindTraining'),
            )}
          </Text>
          <Fact
            label={t('register.member')}
            value={t('register.memberValue', {
              name: person.fullName,
              memberNo: person.memberNo,
            })}
          />
          <Fact
            label={t('register.age')}
            value={t('register.ageValue', {
              age: person.age,
              date: longDate(person.birthDate),
            })}
          />
          {single ? (
            <>
              <Fact label={t('register.programme')} value={team.name} />
              <Fact label={t('register.level')} value={t('register.levelValue')} />
            </>
          ) : (
            <Fact
              label={t('register.ageGroup')}
              value={t('register.teamValue', { team: team.name })}
            />
          )}
          {blocked ? (
            <Fact
              label={t('register.status')}
              color="red"
              value={t(`register.state.${blocked}.${person.you ? 'text' : 'other'}`, {
                name: person.fullName,
              })}
            />
          ) : null}
        </Card>
        {person.outsideAgeGroup && !blocked ? (
          <View style={styles.notice}>
            <Icon name="info" size={18} color={colors.amber} />
            <Text variant="caption" color="amber" style={{ flex: 1 }}>
              {t('register.otherAge')}
            </Text>
          </View>
        ) : null}
        {agree ? (
          <Card>
            <Checkbox
              label={t('register.consent', { name: person.fullName })}
              checked={consent}
              onChange={setConsent}
            />
          </Card>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  people: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.md,
    backgroundColor: colors.amberTint,
  },
});
