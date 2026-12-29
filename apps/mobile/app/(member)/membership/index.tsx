import { addDays, mainMemberAge, type MembershipOverview } from '@sportex/shared';
import {
  Button,
  Icon,
  IconTile,
  ListPanel,
  ListRow,
  Panel,
  Text,
  colors,
  fonts,
} from '@sportex/ui';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { useClubTime } from '../../../src/lib/club-time';
import { longDate } from '../../../src/lib/dates';
import { queries } from '../../../src/lib/queries';
import { dots, firstName, joinNames, money } from '../../../src/lib/text';
import { MembershipCard } from '../../../src/member/MembershipCard';
import { QueryView, Screen } from '../../../src/ui/Screen';

const DAY = 24 * 60 * 60_000;
const daysBetween = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / DAY;

export default function Membership() {
  const { t } = useTranslation();
  const membership = useQuery(queries.membership);
  return (
    <Screen title={t('membership.title')} onRefresh={membership.refetch}>
      <QueryView query={membership}>{(data) => <Content data={data} />}</QueryView>
    </Screen>
  );
}

function Content({ data }: { data: MembershipOverview }) {
  const { t } = useTranslation();
  const club = useClubTime();
  const { linkedTo, owed, lastPayment, switchRequest } = data;
  const paidOn = lastPayment && club.date(club.dayOf(lastPayment.paidAt));
  const switchText =
    switchRequest?.status === 'PENDING'
      ? t('membership.switchWaiting')
      : t(data.canSwitch ? 'membership.switchOpen' : 'membership.switchFrom', {
          age: mainMemberAge,
        });
  return (
    <>
      {data.renewedUntil ? (
        <View style={styles.banner}>
          <Icon name="check" size={18} color={colors.green} />
          <Text variant="label" color="green" style={{ flex: 1 }}>
            {t('membership.renewed', { date: club.date(data.renewedUntil) })}
          </Text>
        </View>
      ) : null}
      <View style={{ gap: 12 }}>
        <MembershipCard membership={data} />
        {linkedTo ? (
          <View style={styles.linked}>
            <Icon name="users" size={18} color={colors.steel} />
            <Text variant="caption" color="steel" style={{ flex: 1, fontSize: 13 }}>
              {t('membership.linked', { name: linkedTo.fullName, memberNo: linkedTo.memberNo })}
            </Text>
          </View>
        ) : null}
      </View>
      {owed ? (
        <Panel style={{ gap: 12, backgroundColor: colors.amberTint }}>
          <View style={{ gap: 4 }}>
            <Text variant="row" color="amber">
              {t('membership.owed', { price: money(owed.amountPiastres, t) })}
            </Text>
            <Text variant="caption" color="amber">
              {t('membership.owedText')}
            </Text>
          </View>
          <Button
            title={t('membership.payNow')}
            variant="secondary"
            size="card"
            onPress={() =>
              router.push({
                pathname: '/membership/checkout',
                params: { renewal: owed.renewalId },
              })
            }
          />
        </Panel>
      ) : null}
      <Period data={data} />
      <ListPanel>
        <ListRow
          leading={<IconTile name="users" />}
          title={t('membership.family')}
          subtitle={joinNames(data.family.map(firstName), t) || t('membership.noFamily')}
          onPress={() => router.push('/family')}
        />
        <ListRow
          leading={<IconTile name="card" />}
          title={t('membership.payments')}
          subtitle={
            lastPayment
              ? dots(
                  t('membership.lastPaid', { date: paidOn }),
                  money(lastPayment.amountPiastres, t),
                )
              : t('membership.noPayments')
          }
          onPress={() => router.push('/payments')}
        />
        {data.type === 'AFFILIATE' ? (
          <ListRow
            leading={<IconTile name="star" tone={data.canSwitch ? 'lime' : 'grey'} />}
            title={t('membership.switch')}
            subtitle={switchText}
            onPress={() => router.push('/membership/switch')}
          />
        ) : null}
      </ListPanel>
      <Panel style={{ gap: 14 }}>
        <Text variant="cardTitle" accessibilityRole="header">
          {t('membership.details')}
        </Text>
        {[
          [t('membership.type'), t(`memberType.${data.type}`)],
          [t('membership.born'), longDate(data.birthDate)],
          [
            t('membership.since'),
            `${club.month(data.memberSince, 'long')} ${data.memberSince.slice(0, 4)}`,
          ],
          ...(data.annualFeePiastres === null
            ? []
            : [[t('membership.fee'), money(data.annualFeePiastres, t)]]),
        ].map(([label, value]) => (
          <View key={label} accessible style={styles.row}>
            <Text color="steel">{label}</Text>
            <Text variant="row" style={{ fontSize: 14, flexShrink: 1, textAlign: 'right' }}>
              {value}
            </Text>
          </View>
        ))}
      </Panel>
    </>
  );
}

function Period({ data: { period, today } }: { data: MembershipOverview }) {
  const { t } = useTranslation();
  const club = useClubTime();
  const renew = (
    <Button
      title={t('membership.renew')}
      size="card"
      onPress={() => router.push('/membership/renew')}
    />
  );
  if (!period) {
    return (
      <Panel style={{ gap: 14 }}>
        <Text>{t('membership.noPeriod')}</Text>
        {renew}
      </Panel>
    );
  }
  const left = daysBetween(today, period.endsOn);
  const length = Math.max(1, daysBetween(period.startsOn, period.endsOn));
  const passed = Math.min(1, Math.max(0, 1 - left / length));
  const ended = left < 0;
  return (
    <Panel style={{ gap: 12 }}>
      <View style={[styles.row, { alignItems: 'flex-end' }]}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text variant="caption" color="steel">
            {t(ended ? 'membership.last' : 'membership.period')}
          </Text>
          <Text variant="row" style={{ fontFamily: fonts.bold }}>
            {club.date(period.startsOn)} – {club.date(period.endsOn)}
          </Text>
        </View>
        {ended ? null : (
          <View accessible style={{ alignItems: 'flex-end' }}>
            <Text variant="title" color="ink">
              {left}
            </Text>
            <Text variant="caption" color="steel">
              {t('membership.daysLeft', { count: left })}
            </Text>
          </View>
        )}
      </View>
      <View style={styles.track}>
        <View style={[styles.bar, { width: `${passed * 100}%` }]} />
      </View>
      <View style={styles.row}>
        <Text variant="caption" color="steel">
          {t('membership.started', { date: club.dayMonth(period.startsOn) })}
        </Text>
        <Text variant="caption" color={ended ? 'red' : 'steel'}>
          {ended
            ? t('membership.endedOn', { date: club.date(period.endsOn) })
            : t('membership.renews', { date: club.date(addDays(period.endsOn, 1)) })}
        </Text>
      </View>
      {renew}
      {ended ? null : (
        <Text variant="caption" color="steel" style={{ textAlign: 'center' }}>
          {t('membership.early')}
        </Text>
      )}
    </Panel>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: 14,
    backgroundColor: colors.greenTint,
  },
  linked: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.bg, overflow: 'hidden' },
  bar: { minWidth: 8, height: 8, borderRadius: 4, backgroundColor: colors.blue },
});
