import { Button, Card, Text, colors, space, radius } from '@sportex/ui';
import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { queries } from '../../../../src/lib/queries';
import { dots } from '../../../../src/lib/text';
import { QueryView, Screen } from '../../../../src/ui/Screen';

const colorOf = {
  PENDING: 'ink',
  APPROVED: 'green',
  REJECTED: 'red',
  CANCELLED: 'steel',
} as const;

export default function Status() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  // The club's answer arrives while the person is away, so an old one is never enough.
  const query = useQuery({ ...queries.registration(id), staleTime: 0 });
  const steps = t('register.steps', { returnObjects: true }) as string[];
  return (
    <Screen title={t('register.statusTitle')} onRefresh={query.refetch}>
      <QueryView query={query}>
        {({ status, member, sport, team, note }) => (
          <Card style={{ gap: space.md }}>
            <Text variant="caption" color={colorOf[status]}>
              {t(`register.${status}.label`)}
            </Text>
            <Text variant="title" accessibilityRole="header">
              {t(`register.${status}.title`)}
            </Text>
            <View>
              <Text>
                {t('register.person', { name: member.fullName, memberNo: member.memberNo })}
              </Text>
              <Text>{dots(sport.name, team.name)}</Text>
            </View>
            <Text>{t(`register.${status}.text`)}</Text>
            {status === 'PENDING' ? (
              <View style={styles.box}>
                {steps.map((step) => (
                  <Text key={step}>{step}</Text>
                ))}
              </View>
            ) : null}
            {note ? (
              <View style={styles.box}>
                <Text variant="label">{t('register.reason')}</Text>
                <Text>{note}</Text>
              </View>
            ) : null}
            <View style={styles.actions}>
              <Button
                title={t('register.toServices')}
                style={styles.action}
                onPress={() => router.dismissTo('/services')}
              />
              {status === 'REJECTED' ? (
                <Button
                  title={t('register.again')}
                  variant="secondary"
                  style={styles.action}
                  onPress={() =>
                    router.push({ pathname: '/register/[sport]', params: { sport: sport.id } })
                  }
                />
              ) : (
                <Button
                  title={t('register.notifications')}
                  variant="secondary"
                  style={styles.action}
                  onPress={() => router.push('/notifications')}
                />
              )}
            </View>
          </Card>
        )}
      </QueryView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  box: {
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
  },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  action: { flexGrow: 1, paddingHorizontal: space.md },
});
