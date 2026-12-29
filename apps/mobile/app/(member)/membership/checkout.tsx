import type { Renewal, RenewalMethod, RenewalOptions } from '@sportex/shared';
import { ActionBar, Button, Card, MessageState, Text, colors, fonts } from '@sportex/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { randomUUID } from 'expo-crypto';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { api } from '../../../src/auth/session';
import { checkoutPage } from '../../../src/lib/checkout-page';
import { useClubTime } from '../../../src/lib/club-time';
import { errorMessage } from '../../../src/lib/error-message';
import { queries } from '../../../src/lib/queries';
import { money } from '../../../src/lib/format';
import { dots } from '../../../src/lib/text';
import { parseItems } from '../../../src/member/renewal-items';
import { PaymentFailed } from '../../../src/ui/PaymentFailed';
import { QueryView, Screen } from '../../../src/ui/Screen';

interface Line {
  memberId: string;
  planId?: string;
  fullName: string;
  pricePiastres: number;
  startsOn: string;
  endsOn: string;
}

/** First with the people to renew, then with the order that waits for its payment. */
export default function CheckoutRoute() {
  const params = useLocalSearchParams<{ items?: string; renewal?: string }>();
  const { t } = useTranslation();
  if (params.renewal) return <Started id={params.renewal} />;
  if (params.items) return <New items={params.items} />;
  return (
    <Screen title={t('renew.confirm')}>
      <MessageState
        icon="card"
        title={t('renew.missing.title')}
        message={t('renew.missing.text')}
        action={{ label: t('renew.title'), onPress: () => router.replace('/membership/renew') }}
      />
    </Screen>
  );
}

function linesOf(options: RenewalOptions, items: string): Line[] {
  return parseItems(items).flatMap(({ memberId, planId }) => {
    const person = options.people.find((one) => one.memberId === memberId);
    const plan = person?.plans.find(({ id }) => id === planId);
    if (!person || !plan) return [];
    const { fullName } = person;
    return [{ memberId, planId, fullName, pricePiastres: plan.pricePiastres, ...plan.period }];
  });
}

function New({ items }: { items: string }) {
  const { t } = useTranslation();
  const options = useQuery(queries.renewalOptions);
  if (options.data) {
    const you = options.data.people[0]?.fullName ?? '';
    return <Checkout lines={linesOf(options.data, items)} paidBy={you} />;
  }
  return (
    <Screen title={t('renew.confirm')}>
      <QueryView query={options}>{() => null}</QueryView>
    </Screen>
  );
}

function Started({ id }: { id: string }) {
  const { t } = useTranslation();
  const query = useQuery({
    ...queries.renewal(id),
    // The provider tells the server when the payment is done.
    refetchInterval: ({ state }) =>
      state.data && !state.data.completed && state.data.payment?.status === 'PENDING'
        ? 2500
        : false,
    staleTime: 0,
  });
  const { data } = query;
  if (!data) {
    return (
      <Screen title={t('renew.confirm')}>
        <QueryView query={query}>{() => null}</QueryView>
      </Screen>
    );
  }
  if (data.completed) {
    return <Redirect href={{ pathname: '/membership/done', params: { renewal: id } }} />;
  }
  // Paid but not used: somebody else had renewed one of these people a moment earlier.
  if (data.payment?.status === 'SUCCEEDED') {
    return (
      <Screen title={t('renew.confirm')}>
        <MessageState
          icon="info"
          title={t('renew.refunded.title')}
          message={t('renew.refunded.text')}
          action={{
            label: t('renew.view'),
            onPress: () => router.dismissTo('/membership'),
          }}
        />
      </Screen>
    );
  }
  return <Checkout lines={data.people} paidBy={data.paidBy} renewal={data} />;
}

const methods = ['CARD', 'WALLET', 'AT_CLUB'] as const;

function Checkout(props: { lines: Line[]; paidBy: string; renewal?: Renewal }) {
  const { lines, paidBy, renewal } = props;
  const { t } = useTranslation();
  const club = useClubTime();
  const client = useQueryClient();
  const payment = renewal?.payment;
  const [method, setMethod] = useState<RenewalMethod>(payment?.method ?? 'CARD');
  // Closing the sheet hides it until the next try fails.
  const [closed, setClosed] = useState(false);
  // The same try keeps its key, so asking again after a lost answer never pays twice.
  const attempt = useRef({ method: '', key: '' });
  const keyFor = (one: RenewalMethod) => {
    if (attempt.current.method !== one) attempt.current = { method: one, key: randomUUID() };
    return attempt.current.key;
  };

  const pay = useMutation({
    mutationFn: async () => {
      const { returnTo } = checkoutPage;
      const again = payment?.status === 'PENDING' && payment.method === method;
      if (renewal && again && (payment.checkoutUrl || method === 'AT_CLUB')) return renewal;
      if (renewal) return api.renewals.pay(renewal.id, { method, returnTo }, keyFor(method));
      const items = lines.flatMap(({ memberId, planId }) => (planId ? [{ memberId, planId }] : []));
      return api.renewals.create({ items, method, returnTo }, keyFor(method));
    },
    onSuccess: async (order) => {
      attempt.current = { method: '', key: '' };
      setClosed(false);
      client.setQueryData(queries.renewal(order.id).queryKey, order);
      void client.invalidateQueries({ queryKey: queries.membership.queryKey });
      if (order.payment?.method === 'AT_CLUB') {
        router.replace({ pathname: '/membership/done', params: { renewal: order.id } });
        return;
      }
      router.setParams({ renewal: order.id });
      const url = order.payment?.checkoutUrl;
      if (!url) return;
      await checkoutPage.open(url);
      await client.invalidateQueries({ queryKey: queries.renewal(order.id).queryKey });
    },
  });

  const total = lines.reduce((sum, { pricePiastres }) => sum + pricePiastres, 0);
  const periods = [
    ...new Set(lines.map((line) => `${club.date(line.startsOn)} – ${club.date(line.endsOn)}`)),
  ];
  const waiting = payment?.status === 'PENDING' && payment.method !== 'AT_CLUB';
  const failure = payment?.status === 'FAILED' ? payment.failure : null;
  const reason = failure === 'CARD_INVALID' ? 'card' : 'failed';
  const action =
    method === 'AT_CLUB'
      ? t('renew.later')
      : waiting && payment.method === method
        ? t('checkout.again')
        : t('renew.pay', { price: money(total, t) });
  return (
    <Screen
      title={t('renew.confirm')}
      footer={
        <ActionBar>
          {pay.error ? (
            <Text variant="caption" color="red" accessibilityRole="alert">
              {errorMessage(pay.error, t)}
            </Text>
          ) : null}
          <Button
            title={action}
            disabled={lines.length === 0}
            loading={pay.isPending}
            onPress={() => pay.mutate()}
          />
        </ActionBar>
      }
    >
      {waiting ? (
        <View style={styles.waiting} accessibilityLiveRegion="polite">
          <Text variant="caption" color="amber">
            {t('renew.waiting')}
          </Text>
        </View>
      ) : null}
      <Card style={{ gap: 12 }}>
        <Text variant="title" accessibilityRole="header">
          {t('renew.summary')}
        </Text>
        {lines.map((line) => (
          <View key={line.memberId} accessible style={styles.row}>
            <Text>{line.fullName}</Text>
            <Text variant="label" style={{ fontSize: 14 }}>
              {money(line.pricePiastres, t)}
            </Text>
          </View>
        ))}
        <View accessible style={styles.row}>
          <Text variant="cardTitle">{t('renew.sum')}</Text>
          <Text variant="cardTitle" color="ink" style={{ fontFamily: fonts.semiBold }}>
            {money(total, t)}
          </Text>
        </View>
        <Text variant="caption" color="steel" style={{ lineHeight: 20 }}>
          {dots(t('renew.paidBy', { name: paidBy }), ...periods)}
        </Text>
      </Card>
      <Card style={{ gap: 12, marginTop: -12 }}>
        <Text variant="title" accessibilityRole="header">
          {t('renew.method')}
        </Text>
        <View accessibilityRole="radiogroup" style={{ gap: 10 }}>
          {methods.map((one) => (
            <Pressable
              key={one}
              accessibilityRole="radio"
              accessibilityLabel={t(`renew.${one}`)}
              aria-checked={method === one}
              onPress={() => setMethod(one)}
              style={[styles.method, method === one && styles.methodOn]}
            >
              <View style={[styles.radio, method === one && { borderWidth: 5 }]} />
              <Text variant="label" style={{ fontSize: 14 }}>
                {t(`renew.${one}`)}
              </Text>
            </Pressable>
          ))}
        </View>
        <Text variant="caption" color="steel">
          {t(method === 'AT_CLUB' ? 'renew.clubText' : 'checkout.secure')}
        </Text>
      </Card>
      <PaymentFailed
        visible={failure !== null && !closed && !pay.isPending}
        title={t(`renew.${reason}.title`)}
        text={t(`renew.${reason}.text`)}
        retry={{ label: t(`renew.${reason}.retry`), onPress: () => pay.mutate() }}
        leave={{ label: t(`renew.${reason}.leave`), onPress: () => setClosed(true) }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  waiting: { borderRadius: 12, padding: 14, backgroundColor: colors.amberTint },
  method: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 50,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  methodOn: { borderColor: colors.blue, backgroundColor: colors.tint },
  radio: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: colors.navy,
    backgroundColor: colors.white,
  },
});
