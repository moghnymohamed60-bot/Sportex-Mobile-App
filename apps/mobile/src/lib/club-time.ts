import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useSession } from '../auth/session';
import { createClubTime, type ClubTime } from './club-clock';

export type { ClubTime };

export function useClubTime(): ClubTime {
  const { t, i18n } = useTranslation();
  const timeZone = useSession((state) => state.user?.club.timezone ?? 'Africa/Cairo');
  return useMemo(() => createClubTime(timeZone, i18n.language, t), [timeZone, i18n.language, t]);
}
