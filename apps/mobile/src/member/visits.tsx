import type { Visitor } from '@sportex/shared';
import { Button, ConfirmSheet, Text } from '@sportex/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { StyleProp, ViewStyle } from 'react-native';
import { api } from '../auth/session';
import { useClubTime } from '../lib/club-time';
import { errorMessage } from '../lib/error-message';
import { confirmed } from '../lib/feedback';
import { queries } from '../lib/queries';

/** "Wednesday, 16 December 2026" */
export function useLongDay() {
  const club = useClubTime();
  return (day: string) =>
    `${club.weekday(day, 'long')}, ${club.dayMonth(day, 'long')} ${day.slice(0, 4)}`;
}

/** The button and the question that ends an invitation. */
export function CancelVisit(props: { visitor: Visitor; style?: StyleProp<ViewStyle> }) {
  const { visitor, style } = props;
  const { t } = useTranslation();
  const client = useQueryClient();
  const [asking, setAsking] = useState(false);
  const cancel = useMutation({
    mutationFn: () => api.visitors.cancel(visitor.id),
    onSuccess: async (saved) => {
      setAsking(false);
      confirmed();
      client.setQueryData(queries.visitor(visitor.id).queryKey, saved);
      router.dismissTo({ pathname: '/visitors/[id]', params: { id: visitor.id } });
      await client.invalidateQueries();
    },
  });
  return (
    <>
      <Button
        title={t('visit.cancel')}
        variant="danger"
        style={style}
        onPress={() => setAsking(true)}
      />
      <ConfirmSheet
        visible={asking}
        title={t('visit.sheet')}
        message={t('visit.sheetText', { name: visitor.name })}
        closeLabel={t('common.close')}
        keepLabel={t('visit.keep')}
        confirmLabel={t('visit.cancel')}
        loading={cancel.isPending}
        onKeep={() => {
          cancel.reset();
          setAsking(false);
        }}
        onConfirm={() => cancel.mutate()}
      >
        {cancel.error ? (
          <Text variant="caption" color="red" accessibilityRole="alert">
            {errorMessage(cancel.error, t)}
          </Text>
        ) : null}
      </ConfirmSheet>
    </>
  );
}
