import type { FamilyMember } from '@sportex/shared';
import {
  ActionBar,
  Button,
  Card,
  ConfirmSheet,
  Text,
  colors,
  radius,
  space,
  pressedStyle,
} from '@sportex/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { api } from '../../../src/auth/session';
import { longDate } from '../../../src/lib/dates';
import { errorMessage } from '../../../src/lib/error-message';
import { confirmed } from '../../../src/lib/feedback';
import { queries } from '../../../src/lib/queries';
import { dots, initials } from '../../../src/lib/text';
import { mainFirst } from '../../../src/member/family-order';
import { QueryView, Screen } from '../../../src/ui/Screen';

export default function Family() {
  const { t } = useTranslation();
  const client = useQueryClient();
  const family = useQuery(queries.family);
  const [leaving, setLeaving] = useState<FamilyMember | null>(null);
  const [asking, setAsking] = useState(false);
  const remove = useMutation({
    mutationFn: api.family.remove,
    onSuccess: async () => {
      setAsking(false);
      confirmed(t('common.saved'));
      // Home, the profile, renewals and sports all show the family.
      await client.invalidateQueries();
    },
  });
  return (
    <Screen
      title={t('family.title')}
      onRefresh={family.refetch}
      footer={
        <ActionBar>
          <Button
            title={t('family.add')}
            label={t('family.addTitle')}
            onPress={() => router.push('/family/add')}
          />
        </ActionBar>
      }
    >
      <QueryView query={family}>
        {({ people }) => {
          const you = people.find(({ relation }) => relation === null);
          return (
            <View style={{ gap: space.md }}>
              <Button title={t('family.renew')} onPress={() => router.push('/membership/renew')} />
              <Text variant="cardTitle" accessibilityRole="header">
                {t('family.count', { count: people.length })}
              </Text>
              {mainFirst(people).map((person) => (
                <PersonCard
                  key={person.id}
                  person={person}
                  // The main member holds the family's membership, so an affiliate can't remove them.
                  fixed={person.type === 'MAIN' && you?.type === 'AFFILIATE'}
                  onRemove={() => {
                    remove.reset();
                    setLeaving(person);
                    setAsking(true);
                  }}
                />
              ))}
            </View>
          );
        }}
      </QueryView>
      <ConfirmSheet
        visible={asking}
        title={t('family.removeTitle', { name: leaving?.fullName })}
        message={t('family.removeText', { name: leaving?.fullName, memberNo: leaving?.memberNo })}
        closeLabel={t('common.close')}
        keepLabel={t('family.cancel')}
        confirmLabel={t('family.remove')}
        loading={remove.isPending}
        onKeep={() => setAsking(false)}
        onConfirm={() => leaving && remove.mutate(leaving.id)}
      >
        {remove.error ? (
          <Text variant="caption" color="red" accessibilityRole="alert">
            {errorMessage(remove.error, t)}
          </Text>
        ) : null}
      </ConfirmSheet>
    </Screen>
  );
}

function PersonCard(props: { person: FamilyMember; fixed: boolean; onRemove: () => void }) {
  const { person, fixed, onRemove } = props;
  const { t } = useTranslation();
  const { relation } = person;
  const you = relation === null;
  const type = !person.active
    ? t('family.ended')
    : person.type === 'MAIN'
      ? t('family.activeMain')
      : t('memberType.AFFILIATE');
  const right = you ? t('family.yourAccount') : fixed ? t('memberType.MAIN') : null;
  return (
    <Card style={{ gap: space.md }}>
      <Text variant="cardTitle">{person.fullName}</Text>
      <View style={styles.row}>
        <View style={[styles.initials, you && { backgroundColor: colors.limeTint }]}>
          <Text variant="row" color={you ? 'limeDark' : 'ink'}>
            {initials(person.fullName)}
          </Text>
        </View>
        <View style={{ flex: 1, gap: space.sm }}>
          <Text variant="caption" color="steel">
            {dots(
              you ? t('family.you') : t(`relation.${relation}`),
              t('family.id', { memberNo: person.memberNo }),
            )}
          </Text>
          <Text variant="caption" color="steel">
            {t('family.born', { date: longDate(person.birthDate) })}
          </Text>
        </View>
        {right ? (
          <Text variant="caption" color="steel">
            {right}
          </Text>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('family.deleteOf', { name: person.fullName })}
            onPress={onRemove}
            style={({ pressed }) => [styles.delete, pressed && pressedStyle]}
          >
            <Text variant="label" color="red">
              {t('family.delete')}
            </Text>
          </Pressable>
        )}
      </View>
      <View style={styles.row}>
        <Text
          variant="caption"
          color={person.active ? 'ink' : 'red'}
          style={fixed ? undefined : { width: 100 }}
        >
          {type}
        </Text>
        {fixed ? null : (
          <Button
            title={t(you ? 'family.dashboard' : 'family.record')}
            label={you ? undefined : t('family.recordOf', { name: person.fullName })}
            variant="secondary"
            style={{ flex: 1 }}
            onPress={() =>
              you
                ? router.push('/dashboard')
                : router.push({ pathname: '/family/[id]', params: { id: person.id } })
            }
          />
        )}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  initials: {
    width: 49,
    height: 49,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.tint,
  },
  delete: {
    minWidth: 98,
    minHeight: 48,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.redTint,
  },
});
