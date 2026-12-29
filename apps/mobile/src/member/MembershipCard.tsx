import type { MembershipOverview } from '@sportex/shared';
import { Logo, LogoSymbol, Text, colors, fonts, radius } from '@sportex/ui';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { useClubTime } from '../lib/club-time';

export function MembershipCard({ membership }: { membership: MembershipOverview }) {
  const { t } = useTranslation();
  const club = useClubTime();
  const { period, renewedUntil, today } = membership;
  const until = renewedUntil ?? period?.endsOn;
  const active = !!period && period.endsOn >= today;
  const state = t(active ? 'membership.active' : period ? 'membership.ended' : 'membership.none');
  return (
    <View style={styles.card}>
      <View
        style={styles.symbol}
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        aria-hidden
      >
        <LogoSymbol on="dark" height={168} />
      </View>
      <View style={styles.top}>
        <Logo on="dark" height={28} />
        <View style={[styles.pill, !active && { backgroundColor: colors.redTint }]}>
          <View style={[styles.dot, !active && { backgroundColor: colors.red }]} />
          <Text variant="chip" color={active ? 'navy' : 'red'}>
            {state}
          </Text>
        </View>
      </View>
      <View style={{ gap: 6 }}>
        <Text variant="title" color="white" accessibilityRole="header">
          {membership.fullName}
        </Text>
        <Text color="mist">{t(`memberType.${membership.type}`)}</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 24 }}>
        <Detail label={t('membership.memberId')} value={membership.memberNo} />
        {until ? <Detail label={t('membership.validUntil')} value={club.date(until)} /> : null}
      </View>
    </View>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <View accessible style={{ gap: 4 }}>
      <Text variant="caption" color="mist" style={{ fontSize: 12 }}>
        {label}
      </Text>
      <Text variant="row" color="white" style={{ fontFamily: fonts.semiBold, fontSize: 16 }}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 214,
    padding: 20,
    gap: 14,
    justifyContent: 'space-between',
    overflow: 'hidden',
    borderRadius: radius.pill,
    backgroundColor: colors.navy,
  },
  symbol: { position: 'absolute', top: 70, start: 190, opacity: 0.12 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 26,
    paddingHorizontal: 10,
    borderRadius: 13,
    backgroundColor: colors.lime,
  },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.navy },
});
