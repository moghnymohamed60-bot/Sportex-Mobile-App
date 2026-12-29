import { zodResolver } from '@hookform/resolvers/zod';
import { ApiError, type Relation } from '@sportex/shared';
import { Button, Card, FilterChip, Text, TextField, colors, space, radius } from '@sportex/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { TFunction } from 'i18next';
import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { z } from 'zod';
import { BirthDateField } from '../../../src/auth/BirthDateField';
import { api } from '../../../src/auth/session';
import { longDate } from '../../../src/lib/dates';
import { errorMessage } from '../../../src/lib/error-message';
import { confirmed } from '../../../src/lib/feedback';
import { goBack, Screen } from '../../../src/ui/Screen';

export default function AddFamily() {
  const { t } = useTranslation();
  const client = useQueryClient();
  const [relation, setRelation] = useState<Relation>();
  const [missing, setMissing] = useState(false);
  const schema = useMemo(
    () =>
      z.object({
        number: z.string().trim().min(1, t('family.numberRequired')).max(20),
        birthDate: z.string().min(1, t('family.dateRequired')),
      }),
    [t],
  );
  const { control, handleSubmit, getValues } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { number: '', birthDate: '' },
  });
  const verify = useMutation({ mutationFn: api.family.find });
  const add = useMutation({
    mutationFn: api.family.add,
    onSuccess: async () => {
      confirmed(t('common.saved'));
      goBack();
      await client.invalidateQueries();
    },
  });
  const found = verify.data;
  // Another number or date is another person.
  const change =
    <T,>(set: (value: T) => void) =>
    (value: T) => {
      set(value);
      verify.reset();
      add.reset();
      setRelation(undefined);
      setMissing(false);
    };
  const error = add.error ?? verify.error;
  return (
    <Screen title={t('family.addTitle')}>
      <Card style={{ gap: space.md }}>
        <Text variant="title" accessibilityRole="header">
          {t('family.verifyTitle')}
        </Text>
        <Controller
          control={control}
          name="number"
          render={({ field, fieldState }) => (
            <TextField
              label={t('family.number')}
              placeholder={t('family.numberPlaceholder')}
              value={field.value}
              onChangeText={change(field.onChange)}
              onBlur={field.onBlur}
              error={fieldState.error?.message}
              autoCorrect={false}
              autoCapitalize="characters"
              maxLength={20}
            />
          )}
        />
        <Text variant="caption" color="steel" style={{ marginTop: -space.sm }}>
          {t('family.numberHint')}
        </Text>
        <Controller
          control={control}
          name="birthDate"
          render={({ field, fieldState }) => (
            <BirthDateField
              value={field.value}
              onChange={change(field.onChange)}
              error={fieldState.error?.message}
            />
          )}
        />
        {found ? (
          <>
            <View style={styles.found} accessibilityLiveRegion="polite">
              <Text variant="row" color="ink">
                ✓ {t('family.found')}
              </Text>
              {[
                [t('family.name'), found.fullName],
                [
                  t('family.birthDate'),
                  t('family.ageValue', { date: longDate(found.birthDate), age: found.age }),
                ],
                [t('family.type'), t(`memberType.${found.type}`)],
              ].map(([label, value]) => (
                <View key={label} accessible style={styles.fact}>
                  <Text variant="caption" color="steel">
                    {label}
                  </Text>
                  <Text variant="label" style={styles.value}>
                    {value}
                  </Text>
                </View>
              ))}
            </View>
            <Text variant="label">{t('family.relation')}</Text>
            <View style={styles.relations}>
              {found.relations.map((one) => (
                <FilterChip
                  key={one}
                  shape="pill"
                  label={t(`relation.${one}`)}
                  selected={relation === one}
                  onPress={() => {
                    setRelation(one);
                    setMissing(false);
                  }}
                />
              ))}
            </View>
          </>
        ) : null}
        {missing || error ? (
          <Text variant="caption" color="red" accessibilityRole="alert">
            {missing ? t('family.relationRequired') : familyError(error, t)}
          </Text>
        ) : null}
        {found ? (
          <Button
            title={t('family.addConfirm')}
            loading={add.isPending}
            onPress={() => {
              if (relation) add.mutate({ ...getValues(), relation });
              else setMissing(true);
            }}
          />
        ) : (
          <Button
            title={t('family.verify')}
            loading={verify.isPending}
            onPress={() => void handleSubmit((values) => verify.mutate(values))()}
          />
        )}
      </Card>
    </Screen>
  );
}

function familyError(error: unknown, t: TFunction) {
  const code = error instanceof ApiError ? error.code : null;
  if (code === 'MEMBERSHIP_NOT_MATCHED') return t('family.notMatched');
  if (code === 'CONFLICT') return t('family.conflict');
  return errorMessage(error, t);
}

const styles = StyleSheet.create({
  found: {
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.blue,
    backgroundColor: colors.tint,
  },
  fact: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
  },
  value: { flexShrink: 1, textAlign: 'right' },
  relations: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
