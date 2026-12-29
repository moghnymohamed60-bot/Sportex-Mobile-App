import { SuccessScreen } from '@sportex/ui';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { longDate } from '../../../src/lib/dates';
import { useConfirmed } from '../../../src/lib/feedback';
import { queries } from '../../../src/lib/queries';
import { money } from '../../../src/lib/format';
import { QueryView, Screen } from '../../../src/ui/Screen';

export default function Done() {
  const { renewal: id = '' } = useLocalSearchParams<{ renewal: string }>();
  const { t } = useTranslation();
  const client = useQueryClient();
  const renewal = useQuery(queries.renewal(id));
  const { data } = renewal;
  useConfirmed(!!data?.completed);
  useEffect(() => {
    // The membership, the family, payments and notifications all show the renewal.
    void client.invalidateQueries();
  }, [client]);

  if (!data) {
    return (
      <Screen title={t('renew.title')}>
        <QueryView query={renewal}>{() => null}</QueryView>
      </Screen>
    );
  }
  const atClub = !data.completed && data.payment?.method === 'AT_CLUB';
  if (!data.completed && !atClub) {
    return <Redirect href={{ pathname: '/membership/checkout', params: { renewal: id } }} />;
  }
  const names = data.people.map(({ fullName }) => fullName);
  const until = data.people.map(({ endsOn }) => endsOn).sort()[0] ?? '';
  const price = money(data.amountPiastres, t);
  return (
    <SuccessScreen
      title={atClub ? t('renew.clubTitle') : t('renew.done', { count: names.length })}
      subtitle={atClub ? t('renew.clubText') : t('renew.until', { date: longDate(until) })}
      card={{
        title: t(atClub ? 'renew.clubCard' : 'renew.paid', { price }),
        details: names.map((name) => (atClub ? name : `✓  ${name}`)).join('\n'),
      }}
      done={{ label: t('common.done'), onPress: () => router.dismissTo('/services') }}
      primary={{ label: t('renew.view'), onPress: () => router.dismissTo('/membership') }}
    />
  );
}
