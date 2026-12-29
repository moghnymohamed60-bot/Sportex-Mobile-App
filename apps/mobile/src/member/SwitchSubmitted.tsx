import { documentTypes, type MembershipSwitch, type SwitchRequest } from '@sportex/shared';
import { Badge, Button, Card, Icon, Text, colors, radius, space } from '@sportex/ui';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { useClubTime } from '../lib/club-time';
import { Fact } from '../ui/Fact';
import { Screen } from '../ui/Screen';
import { TextLink } from '../ui/Section';

const toMembership = () => router.dismissTo('/membership');

/** The request while the club looks at it. */
export function SwitchSubmitted(props: {
  member: Pick<MembershipSwitch, 'fullName' | 'memberNo'>;
  request: SwitchRequest;
}) {
  const { member, request } = props;
  const { t } = useTranslation();
  const club = useClubTime();
  return (
    <Screen
      title={t('switch.submittedTitle')}
      onBack={toMembership}
      trailing={<TextLink label={t('common.done')} onPress={toMembership} />}
    >
      <Card style={{ gap: space.lg }}>
        <View style={styles.icon}>
          <Icon name="check" size={32} color={colors.navy} />
        </View>
        <Text variant="title" accessibilityRole="header" style={styles.center}>
          {t('switch.sent')}
        </Text>
        <Text color="steel" style={styles.center}>
          {t('switch.reference', { reference: request.reference })}
        </Text>
        <View style={styles.box}>
          <Text variant="cardTitle">{t('switch.box')}</Text>
          <Text variant="caption" color="steel">
            {t('switch.member', { name: member.fullName, memberNo: member.memberNo })}
          </Text>
          <Fact
            label={t('switch.docs')}
            value={t('switch.docsValue', {
              count: request.documents,
              total: documentTypes.length,
            })}
          />
          <Fact label={t('switch.submitted')} value={club.date(club.dayOf(request.submittedAt))} />
          <View style={styles.row}>
            <Text variant="caption" color="steel">
              {t('switch.status')}
            </Text>
            <Badge label={t('switch.review')} tone="warning" />
          </View>
        </View>
        <Text variant="caption" color="steel" style={styles.center}>
          {t('switch.notice')}
        </Text>
        <Button title={t('switch.toMembership')} onPress={toMembership} />
        <Button
          title={t('switch.toServices')}
          variant="secondary"
          onPress={() => router.dismissTo('/services')}
        />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  icon: {
    alignSelf: 'center',
    width: 80,
    height: 80,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.lime,
  },
  center: { textAlign: 'center' },
  box: { gap: space.md, padding: space.lg, borderRadius: radius.md, backgroundColor: colors.bg },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
