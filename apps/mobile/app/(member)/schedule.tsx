import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { MessageState } from '@sportex/ui';
import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { useClubTime } from '../../src/lib/club-time';
import { queries } from '../../src/lib/queries';
import { dots } from '../../src/lib/text';
import { DayView } from '../../src/member/DayView';
import { WeekView } from '../../src/member/WeekView';
import { QueryView, Screen } from '../../src/ui/Screen';

/** The whole week, or one day of it with `?day=2026-12-11`. */
export default function Schedule() {
  const { t } = useTranslation();
  const club = useClubTime();
  const params = useLocalSearchParams<{ day?: string }>();
  const day = z.iso.date().safeParse(params.day).data;
  const schedule = useQuery({ ...queries.schedule(day), placeholderData: keepPreviousData });
  const data = schedule.data;
  const teams = data?.teams.map((team) => team.name).join(', ');
  const [first, last] = [data?.days[0]?.day, data?.days[6]?.day];
  const week =
    first && last
      ? `${first.slice(0, 7) === last.slice(0, 7) ? club.dayNumber(first) : club.dayMonth(first, 'long')} – ${club.dayMonth(last, 'long')}`
      : undefined;
  return (
    <Screen
      title={day ? club.dayLabel(day, 'long') : t('schedule.title')}
      subtitle={data ? (day ? teams : dots(teams, week)) : undefined}
      onRefresh={schedule.refetch}
    >
      <QueryView query={schedule}>
        {(loaded) =>
          !loaded.teams.length ? (
            <MessageState
              icon="calendar"
              title={t('schedule.noTeam')}
              message={t('schedule.noTeamText')}
            />
          ) : day ? (
            <DayView data={loaded} day={day} />
          ) : (
            <WeekView data={loaded} />
          )
        }
      </QueryView>
    </Screen>
  );
}
