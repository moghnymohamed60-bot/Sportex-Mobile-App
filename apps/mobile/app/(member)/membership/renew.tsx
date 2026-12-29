import type { RenewalOptions } from '@sportex/shared';
import { Button, Card, CheckMark, FilterChip, Text, colors, radius } from '@sportex/ui';
import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { useClubTime } from '../../../src/lib/club-time';
import { queries } from '../../../src/lib/queries';
import { dots, money } from '../../../src/lib/text';
import { mainFirst } from '../../../src/member/family-order';
import { formatItems } from '../../../src/member/renewal-items';
import { QueryView, Screen } from '../../../src/ui/Screen';

export default function Renew() {
  const { t } = useTranslation();
  const options = useQuery({ ...queries.renewalOptions, staleTime: 0 });
  return (
    <Screen title={t('renew.title')} onRefresh={options.refetch}>
      <QueryView query={options}>{(data) => <Choose data={data} />}</QueryView>
    </Screen>
  );
}

function Choose({ data }: { data: RenewalOptions }) {
  const { t } = useTranslation();
  const club = useClubTime();
  // The plan is part of the address, so a link can open one.
  const params = useLocalSearchParams<{ months?: string }>();
  const lengths = [
    ...new Set(data.people.flatMap(({ plans }) => plans.map(({ months }) => months))),
  ].sort((a, b) => b - a);
  const asked = Number(params.months);
  const months = lengths.includes(asked) ? asked : lengths[0];
  const people = mainFirst(data.people).map((person) => ({
    ...person,
    plan: person.renewedUntil ? undefined : person.plans.find((plan) => plan.months === months),
  }));
  const you = data.people[0]?.memberId;
  const [chosen, setChosen] = useState<string[]>(you ? [you] : []);

  const open = people.filter(({ plan }) => plan);
  const selected = open.flatMap(({ memberId, plan }) =>
    plan && chosen.includes(memberId) ? [{ memberId, plan }] : [],
  );
  const total = selected.reduce((sum, { plan }) => sum + plan.pricePiastres, 0);
  const prices = new Set(open.map(({ plan }) => plan?.pricePiastres));
  const [price] = prices;
  const periods = [
    ...new Set(
      selected.map(({ plan: { period } }) =>
        [period.startsOn, period.endsOn].map(club.date).join(' – '),
      ),
    ),
  ];
  const lengthName = (count: number) =>
    count % 12 ? t('renew.months', { count }) : t('renew.years', { count: count / 12 });
  return (
    <View style={{ gap: 12 }}>
      <Text variant="cardTitle" accessibilityRole="header" style={{ fontSize: 16 }}>
        {prices.size === 1 && price !== undefined
          ? t('renew.each', { price: money(price, t) })
          : t('renew.choose')}
      </Text>
      {lengths.length > 1 ? (
        <View style={{ gap: 4 }}>
          <Text variant="label">{t('renew.length')}</Text>
          <View style={styles.wrap}>
            {lengths.map((one) => (
              <FilterChip
                key={one}
                shape="pill"
                label={lengthName(one)}
                selected={one === months}
                onPress={() => router.setParams({ months: `${one}` })}
              />
            ))}
          </View>
        </View>
      ) : null}
      <View style={styles.wrap}>
        <Button
          title={t('renew.all')}
          variant="secondary"
          size="small"
          style={styles.half}
          onPress={() => setChosen(open.map(({ memberId }) => memberId))}
        />
        <Button
          title={t('renew.clear')}
          variant="secondary"
          size="small"
          style={styles.half}
          onPress={() => setChosen([])}
        />
      </View>
      {people.map(({ plan, ...person }) => {
        const on = !!plan && chosen.includes(person.memberId);
        const details = dots(
          person.relation ? t(`relation.${person.relation}`) : t('renew.you'),
          t('renew.id', { memberNo: person.memberNo }),
          t(`renew.short.${person.type}`),
        );
        const value = plan
          ? money(plan.pricePiastres, t)
          : person.renewedUntil
            ? t('renew.already', { date: club.date(person.renewedUntil) })
            : t('renew.noPlan');
        return (
          <Pressable
            key={person.memberId}
            accessibilityRole="checkbox"
            accessibilityLabel={`${person.fullName}, ${details}, ${value}`}
            aria-checked={on}
            aria-disabled={!plan}
            disabled={!plan}
            onPress={() =>
              setChosen(
                on ? chosen.filter((id) => id !== person.memberId) : [...chosen, person.memberId],
              )
            }
            style={[styles.person, on && styles.personOn]}
          >
            {plan ? <CheckMark checked={on} /> : null}
            <View style={{ flex: 1, gap: 6 }}>
              <Text variant="cardTitle">{person.fullName}</Text>
              <Text variant="caption" color="steel" style={{ lineHeight: 20 }}>
                {details}
              </Text>
            </View>
            <Text
              variant={plan ? 'row' : 'caption'}
              color={on ? 'ink' : 'steel'}
              style={{ flexShrink: 1, textAlign: 'right' }}
            >
              {value}
            </Text>
          </Pressable>
        );
      })}
      <Card style={{ gap: 10 }}>
        <Text variant="cardTitle" accessibilityLiveRegion="polite">
          {dots(
            t('renew.selected', { count: selected.length }),
            t('renew.total', { price: money(total, t) }),
          )}
        </Text>
        {periods.map((period) => (
          <Text key={period} variant="caption" color="steel">
            {t('renew.period', { period })}
          </Text>
        ))}
        <Button
          title={t('renew.continue')}
          size="card"
          disabled={selected.length === 0}
          onPress={() =>
            router.push({
              pathname: '/membership/checkout',
              params: { items: formatItems(selected) },
            })
          }
        />
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  half: { flexGrow: 1 },
  person: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 86,
    padding: 13,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  personOn: { borderColor: colors.blue, backgroundColor: colors.tint },
});
