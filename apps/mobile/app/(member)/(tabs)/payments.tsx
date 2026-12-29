import type { Payment, PaymentPurpose, PaymentSummary } from '@sportex/shared';
import {
  Button,
  IconTile,
  ListPanel,
  ListRow,
  MessageState,
  Card,
  Text,
  colors,
  space,
  radius,
  type IconName,
  type Tone,
} from '@sportex/ui';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { useClubTime } from '../../../src/lib/club-time';
import { queries } from '../../../src/lib/queries';
import { money } from '../../../src/lib/format';
import { dots } from '../../../src/lib/text';
import { Columns } from '../../../src/ui/Bars';
import { QueryView, Screen } from '../../../src/ui/Screen';
import { Section } from '../../../src/ui/Section';

const looks: Record<PaymentPurpose, { name: IconName; tone: Tone }> = {
  ACADEMY: { name: 'basketball', tone: 'neutral' },
  RENEWAL: { name: 'card', tone: 'neutral' },
  GYM: { name: 'pulse', tone: 'neutral' },
  BOOKING: { name: 'court', tone: 'neutral' },
  TRIP: { name: 'bus', tone: 'neutral' },
  VISITOR: { name: 'qr', tone: 'amber' },
};
/** From the largest share to the smallest. */
const shares = [colors.navy, colors.blue, colors.olive, colors.sky, colors.steel, colors.silver];

const openBooking = (id: string) => router.push({ pathname: '/bookings/[id]', params: { id } });
const openTrip = (id: string) => router.push({ pathname: '/trips/booking/[id]', params: { id } });

export default function Payments() {
  const { t } = useTranslation();
  const club = useClubTime();
  const summary = useQuery(queries.paymentSummary);
  const list = useInfiniteQuery(queries.payments);
  const membership = useQuery(queries.membership);
  const refetch = () => Promise.all([summary.refetch(), list.refetch(), membership.refetch()]);
  const { data } = summary;
  const [first, last] = [data?.months[0]?.month, data?.months.at(-1)?.month];
  const both = {
    data: data &&
      list.data &&
      membership.data && {
        summary: data,
        pages: list.data.pages,
        owed: membership.data.owed,
      },
    error: summary.error ?? list.error ?? membership.error,
    refetch,
  };
  return (
    <Screen
      kind="tab"
      title={t('payments.title')}
      subtitle={
        data && first && last
          ? dots(
              data.fullName,
              `${club.month(`${first}-01`)} – ${club.month(`${last}-01`)} ${last.slice(0, 4)}`,
            )
          : undefined
      }
      onRefresh={refetch}
    >
      <QueryView query={both}>
        {({ summary: figures, pages, owed }) => {
          const items = pages.flatMap((page) => page.items);
          if (!items.length && !figures.due.length && !owed) {
            return (
              <MessageState
                icon="card"
                title={t('payments.empty')}
                message={t('payments.emptyText')}
              />
            );
          }
          return (
            <>
              <Summary summary={figures} />
              {figures.due.length || owed ? (
                <Section title={t('payments.due')}>
                  <ListPanel>
                    {owed ? (
                      <ListRow
                        leading={<IconTile name="card" />}
                        title={t('payments.renewal')}
                        subtitle={t('payments.purpose.RENEWAL')}
                        value={money(owed.amountPiastres, t)}
                        onPress={() => router.push('/membership')}
                      />
                    ) : null}
                    {figures.due.map((due) => (
                      <ListRow
                        key={due.bookingId}
                        leading={<IconTile name="court" />}
                        title={due.title}
                        subtitle={dots(
                          club.dayLabel(club.dayOf(due.hours[0] ?? '')),
                          club.hourRanges(due.hours),
                        )}
                        value={money(due.amountPiastres, t)}
                        onPress={() => openBooking(due.bookingId)}
                      />
                    ))}
                  </ListPanel>
                </Section>
              ) : null}
              {figures.purposes.length ? <Shares summary={figures} /> : null}
              {items.length ? (
                <Section title={t('payments.recent')}>
                  <History items={items} summary={figures} />
                  {list.hasNextPage ? (
                    <Button
                      title={t('common.more')}
                      variant="link"
                      loading={list.isFetchingNextPage}
                      onPress={() => void list.fetchNextPage()}
                    />
                  ) : null}
                </Section>
              ) : null}
            </>
          );
        }}
      </QueryView>
    </Screen>
  );
}

function Summary({ summary: { months, count } }: { summary: PaymentSummary }) {
  const { t } = useTranslation();
  const club = useClubTime();
  const total = months.reduce((sum, { totalPiastres }) => sum + totalPiastres, 0);
  const most = Math.max(1, ...months.map(({ totalPiastres }) => totalPiastres));
  const current = months.at(-1);
  const name = (month: string | undefined, width: 'short' | 'long') =>
    month ? club.month(`${month}-01`, width) : '';
  return (
    <View style={styles.summary}>
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Text variant="caption" color="mist">
            {t('payments.total')}
          </Text>
          <Text variant="display" color="white">
            {money(total, t)}
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text variant="label" color="white">
            {t('payments.count', { count })}
          </Text>
          <Text variant="caption" color="mist">
            {t('payments.since', { month: name(months[0]?.month, 'long') })}
          </Text>
        </View>
      </View>
      <Columns
        dark
        columns={months.map(({ month, totalPiastres }) => ({
          key: month,
          value: (totalPiastres / 100).toLocaleString('en'),
          label: name(month, 'short'),
          size: totalPiastres / most,
        }))}
      />
      <View style={styles.soFar}>
        <Text variant="label" color="mist" style={{ flex: 1 }}>
          {t('payments.soFar', { month: name(current?.month, 'long') })}
        </Text>
        <Text variant="row" color="lime">
          {money(current?.totalPiastres ?? 0, t)}
        </Text>
      </View>
    </View>
  );
}

function Shares({ summary: { purposes } }: { summary: PaymentSummary }) {
  const { t } = useTranslation();
  const total = purposes.reduce((sum, { totalPiastres }) => sum + totalPiastres, 0);
  return (
    <Card style={{ gap: space.lg }}>
      <Text variant="cardTitle" accessibilityRole="header">
        {t('payments.where')}
      </Text>
      <View style={styles.shareBar}>
        {purposes.map(({ purpose, totalPiastres }, index) => (
          <View
            key={purpose}
            style={{
              flexGrow: totalPiastres,
              flexBasis: 0,
              minWidth: 6,
              borderRadius: 3,
              backgroundColor: shares[index],
            }}
          />
        ))}
      </View>
      <View>
        {purposes.map(({ purpose, totalPiastres }, index) => (
          <View key={purpose} accessible style={[styles.share, index > 0 && styles.line]}>
            <View style={[styles.dot, { backgroundColor: shares[index] }]} />
            <Text style={{ flex: 1 }}>{t(`payments.purpose.${purpose}`)}</Text>
            <Text variant="label" color="steel">
              {Math.round((totalPiastres / total) * 100)}%
            </Text>
            <Text variant="row" style={styles.amount}>
              {money(totalPiastres, t)}
            </Text>
          </View>
        ))}
      </View>
    </Card>
  );
}

/** Newest first, with one panel for each month. */
function History({ items, summary }: { items: Payment[]; summary: PaymentSummary }) {
  const { t } = useTranslation();
  const club = useClubTime();
  const months = new Map<string, Payment[]>();
  for (const item of items) {
    const month = club.dayOf(item.paidAt).slice(0, 7);
    months.set(month, [...(months.get(month) ?? []), item]);
  }
  return [...months].map(([month, rows]) => {
    const total = summary.months.find((one) => one.month === month)?.totalPiastres;
    const thisYear = month.startsWith(summary.now.slice(0, 4));
    return (
      <View key={month} style={{ gap: space.md }}>
        <View style={styles.row}>
          <Text variant="label" color="steel" style={{ flex: 1 }}>
            {club.month(`${month}-01`, 'long')}
            {thisYear ? '' : ` ${month.slice(0, 4)}`}
          </Text>
          {total === undefined ? null : (
            <Text variant="label" color="steel">
              {money(total, t)}
            </Text>
          )}
        </View>
        <ListPanel>
          {rows.map((row) => {
            const { bookingId, tripBookingId } = row;
            return (
              <ListRow
                key={row.id}
                leading={<IconTile {...looks[row.purpose]} />}
                title={row.description}
                subtitle={dots(
                  club.dayMonth(club.dayOf(row.paidAt)),
                  t(`payments.purpose.${row.purpose}`),
                )}
                value={money(row.amountPiastres, t)}
                valueLabel={t(row.refundedPiastres ? 'payments.refunded' : 'payments.paid')}
                onPress={
                  bookingId
                    ? () => openBooking(bookingId)
                    : tripBookingId
                      ? () => openTrip(tripBookingId)
                      : undefined
                }
              />
            );
          })}
        </ListPanel>
      </View>
    );
  });
}

const styles = StyleSheet.create({
  summary: {
    gap: space.lg,
    padding: space.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.navy,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  soFar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space.md,
    minHeight: 48,
    borderRadius: radius.md,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  shareBar: { flexDirection: 'row', gap: space.xs, height: 12 },
  share: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 48 },
  line: { borderTopWidth: 1, borderTopColor: colors.border },
  dot: { width: 10, height: 10, borderRadius: 5 },
  amount: { minWidth: 80, textAlign: 'right' },
});
