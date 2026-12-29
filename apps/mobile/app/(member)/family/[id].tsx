import { Button, Card, Text } from '@sportex/ui';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useClubTime } from '../../../src/lib/club-time';
import { longDate } from '../../../src/lib/dates';
import { queries } from '../../../src/lib/queries';
import { dots } from '../../../src/lib/text';
import { goBack, QueryView, Screen } from '../../../src/ui/Screen';

const large = { fontSize: 15, lineHeight: 23 } as const;

export default function Record() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const club = useClubTime();
  const record = useQuery(queries.familyRecord(id));
  return (
    <Screen title={t('family.recordTitle')} onRefresh={record.refetch}>
      <QueryView query={record}>
        {(person) => (
          <View style={{ gap: 12 }}>
            <Card style={{ gap: 10 }}>
              <Text variant="caption" color="ink">
                {t('family.viewOnly')}
              </Text>
              <Text variant="title" accessibilityRole="header">
                {person.fullName}
              </Text>
              <Text style={large}>
                {dots(
                  person.relation && t(`relation.${person.relation}`),
                  t('family.id', { memberNo: person.memberNo }),
                )}
              </Text>
              <Text style={large}>{t('family.born', { date: longDate(person.birthDate) })}</Text>
              <Text color="ink" style={large}>
                {t(`memberType.${person.type}`)}
              </Text>
            </Card>
            <Card style={{ gap: 10, minHeight: 120 }}>
              <Text variant="cardTitle" accessibilityRole="header">
                {t('family.attendance')}
              </Text>
              <Text style={large}>
                {person.attendance.total
                  ? t('family.attended', person.attendance)
                  : t('family.noAttendance')}
              </Text>
            </Card>
            <Card style={{ gap: 10, minHeight: 120 }}>
              <Text variant="cardTitle" accessibilityRole="header">
                {t('family.training')}
              </Text>
              {person.teams.length ? (
                <>
                  <Text style={large}>{person.teams.map(({ name }) => name).join(', ')}</Text>
                  {person.upNext.length ? (
                    person.upNext.map((session) => (
                      <View key={session.id}>
                        <Text variant="row">{session.title}</Text>
                        <Text variant="caption" color="steel">
                          {dots(
                            club.dayLabel(club.dayOf(session.startsAt)),
                            club.range(session),
                            session.location,
                          )}
                        </Text>
                      </View>
                    ))
                  ) : (
                    <Text color="steel">{t('family.noSessions')}</Text>
                  )}
                </>
              ) : (
                <Text style={large}>{t('family.noTraining')}</Text>
              )}
            </Card>
            <Button title={t('family.back')} variant="secondary" size="card" onPress={goBack} />
          </View>
        )}
      </QueryView>
    </Screen>
  );
}
