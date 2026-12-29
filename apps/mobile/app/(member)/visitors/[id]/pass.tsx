import type { Visitor } from '@sportex/shared';
import {
  BottomSheet,
  Button,
  Logo,
  QrCode,
  Text,
  colors,
  radius,
  shadows,
  space,
} from '@sportex/ui';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useClubTime } from '../../../../src/lib/club-time';
import { longDate } from '../../../../src/lib/dates';
import { queries } from '../../../../src/lib/queries';
import { passHtml } from '../../../../src/lib/pass-html';
import { printPdf } from '../../../../src/lib/print-pdf';
import { sharePass } from '../../../../src/lib/share-pass';
import { dots } from '../../../../src/lib/text';
import { CancelVisit, useLongDay } from '../../../../src/member/visits';
import { Fact } from '../../../../src/ui/Fact';
import { QueryView, Screen } from '../../../../src/ui/Screen';

export default function PassRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const query = useQuery({
    ...queries.visitor(id),
    // Shows at once that the gate has scanned it.
    refetchInterval: 10_000,
  });
  if (query.data && !query.data.pass) {
    return <Redirect href={{ pathname: '/visitors/[id]', params: { id } }} />;
  }
  return (
    <Screen title={t('pass.title')} onRefresh={query.refetch}>
      <QueryView query={query}>
        {(visitor) => (visitor.pass ? <Pass visitor={visitor} pass={visitor.pass} /> : null)}
      </QueryView>
    </Screen>
  );
}

function Pass({ visitor, pass }: { visitor: Visitor; pass: NonNullable<Visitor['pass']> }) {
  const { t } = useTranslation();
  const club = useClubTime();
  const longDay = useLongDay();
  const { width } = useWindowDimensions();
  const [atGate, setAtGate] = useState(false);
  const shortDay = club.dayLabel(visitor.visitDate);
  const share = useMutation({
    mutationFn: () => sharePass(t('pass.message', { date: shortDay, url: pass.shareUrl })),
  });
  const pdf = useMutation({
    mutationFn: () => passHtml(pass.shareUrl).then((html) => printPdf(html, t('visit.title'))),
  });
  const { fullName, memberNo } = visitor.invitedBy;
  const valid = t('pass.valid', { date: shortDay });
  const code = t('pass.code', { code: pass.code });
  const names = (
    <View style={{ alignItems: 'center', gap: space.sm }}>
      <Text variant="label" style={styles.center}>
        {visitor.name}
      </Text>
      {visitor.nameAr ? (
        <Text variant="label" style={[styles.center, { writingDirection: 'rtl' }]}>
          {visitor.nameAr}
        </Text>
      ) : null}
    </View>
  );
  return (
    <View style={{ gap: space.md }}>
      <View style={styles.pass}>
        <View style={styles.top} />
        <Logo height={30} />
        <Text variant="caption" color="steel">
          {valid}
        </Text>
        <View style={styles.frame}>
          <QrCode value={pass.code} size={170} label={t('pass.qr')} />
        </View>
        <Text variant="caption" color="steel" selectable>
          {code}
        </Text>
        {names}
        <View style={styles.facts}>
          <Fact label={t('pass.validOn')} value={longDay(visitor.visitDate)} />
          <Fact label={t('pass.birthDate')} value={longDate(visitor.birthDate)} />
          <Fact label={t('pass.invitedBy')} value={dots(fullName, memberNo)} />
        </View>
      </View>
      <View style={styles.row}>
        <CancelVisit visitor={visitor} style={styles.button} />
        <Button
          title={t('pass.show')}
          variant="secondary"
          style={styles.button}
          onPress={() => setAtGate(true)}
        />
      </View>
      <View style={styles.row}>
        <Button
          title={t('pass.share')}
          variant="secondary"
          style={styles.button}
          loading={share.isPending}
          onPress={() => share.mutate()}
        />
        <Button
          title={t('pass.pdf')}
          variant="secondary"
          style={styles.button}
          loading={pdf.isPending}
          onPress={() => pdf.mutate()}
        />
      </View>
      {share.error || pdf.error ? (
        <Text variant="caption" color="red" accessibilityRole="alert">
          {t('pass.failed')}
        </Text>
      ) : share.data === 'copied' ? (
        <Text variant="caption" color="green" accessibilityLiveRegion="polite">
          {t('pass.copied')}
        </Text>
      ) : null}
      <BottomSheet
        visible={atGate}
        title={t('pass.show')}
        closeLabel={t('common.close')}
        onClose={() => setAtGate(false)}
      >
        <View style={{ alignItems: 'center', gap: space.md }}>
          <QrCode value={pass.code} size={Math.min(width - 60, 320)} label={t('pass.qr')} />
          <Text variant="row" selectable style={styles.center}>
            {pass.code}
          </Text>
          {names}
          <Text variant="caption" color="ink">
            {valid}
          </Text>
          <Text variant="caption" color="steel" style={styles.center}>
            {t('pass.gateText')}
          </Text>
        </View>
        <Button title={t('common.done')} onPress={() => setAtGate(false)} />
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  pass: {
    alignItems: 'center',
    gap: space.sm,
    paddingBottom: space.xl,
    overflow: 'hidden',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    boxShadow: shadows.card,
  },
  top: { alignSelf: 'stretch', height: 6, marginBottom: space.xs, backgroundColor: colors.lime },
  frame: {
    overflow: 'hidden',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  facts: {
    alignSelf: 'stretch',
    gap: space.md,
    paddingHorizontal: space.xxl,
    paddingTop: space.md,
  },
  row: { flexDirection: 'row', gap: space.md },
  button: { flex: 1, paddingHorizontal: space.sm },
  center: { textAlign: 'center' },
});
