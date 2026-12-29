import type { LeagueRow, MatchRef } from '@sportex/shared';
import type { TFunction } from 'i18next';
import type { ClubTime } from '../lib/club-time';
import { dots } from '../lib/text';

/** "8–3", or "8–1–3" once there is a draw. */
export const recordOf = ({ won, drawn, lost }: LeagueRow) =>
  [won, drawn || null, lost].filter((n) => n !== null).join('–');

export const versus = (match: MatchRef, t: TFunction) =>
  t('session.versus', { opponent: match.opponent });

/** "Round 11 • Fri 11 Dec • vs Ahly U16" */
export const matchLine = (match: MatchRef, club: ClubTime, t: TFunction) =>
  dots(
    match.round && t('standings.round', { round: match.round }),
    club.dayLabel(club.dayOf(match.startsAt)),
    versus(match, t),
  );
