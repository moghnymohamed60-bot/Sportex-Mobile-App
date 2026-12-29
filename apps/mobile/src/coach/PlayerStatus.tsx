import type { CoachPlayers } from '@sportex/shared';
import { Badge } from '@sportex/ui';
import { useTranslation } from 'react-i18next';

/** All that a coach sees of a player's health. */
export function PlayerStatus({ status }: { status: CoachPlayers['players'][number]['status'] }) {
  const { t } = useTranslation();
  return (
    <Badge
      label={t(`coach.status.${status}`)}
      tone={status === 'MEDICAL_HOLD' ? 'danger' : 'success'}
    />
  );
}
