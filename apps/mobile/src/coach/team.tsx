import type { TeamRef } from '@sportex/shared';
import { MessageState } from '@sportex/ui';
import { useTranslation } from 'react-i18next';
import { create } from 'zustand';
import { useSession } from '../auth/session';
import { TeamPicker } from '../member/TeamPicker';

const useChoice = create<{ userId?: string; team?: string }>(() => ({}));

/** The team chosen in one tab is also the team of the others. Until then the API picks it. */
export function useCoachTeam() {
  const userId = useSession((state) => state.user?.id);
  const choice = useChoice();
  return choice.userId === userId ? choice.team : undefined;
}

export function CoachTeams({ teams, team }: { teams: TeamRef[]; team: TeamRef }) {
  const userId = useSession((state) => state.user?.id);
  return (
    <TeamPicker
      teams={teams}
      selected={team.id}
      onSelect={(id) => useChoice.setState({ userId, team: id })}
    />
  );
}

export function NoTeam() {
  const { t } = useTranslation();
  return <MessageState icon="users" title={t('coach.noTeam')} message={t('coach.noTeamText')} />;
}
