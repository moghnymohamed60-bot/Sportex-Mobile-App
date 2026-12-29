'use client';
import type { BodyArea, CaseStage, ClearanceStatus, InjuryReport } from '@sportex/shared';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { dots } from '@/lib/format';
import { useFormat } from '@/lib/session';
import { Chip, Facts, type Tone } from '@/ui/kit';

const stageTones: Record<CaseStage, Tone> = {
  NEW: 'red',
  TREATMENT: 'lime',
  RECOVERY: 'blue',
  READY_TO_CLEAR: 'amber',
  CLOSED: 'grey',
};
export function StageChip({ stage }: { stage: CaseStage }) {
  const { t } = useTranslation();
  return <Chip tone={stageTones[stage]}>{t(`stages.${stage}`)}</Chip>;
}

export function ClearanceChip({ status }: { status: ClearanceStatus }) {
  const { t } = useTranslation();
  return <Chip tone={status === 'CLEARED' ? 'lime' : 'red'}>{t(`clearanceStatus.${status}`)}</Chip>;
}

/** "Right ankle" */
export const injuryName = (
  injury: { bodyArea: BodyArea; side: 'LEFT' | 'RIGHT' | 'BOTH' | null },
  t: TFunction,
) =>
  injury.side
    ? t(`sides.${injury.side}`, { area: t(`areas.${injury.bodyArea}`).toLowerCase() })
    : t(`areas.${injury.bodyArea}`);

export const playerLine = (player: {
  memberNo: string;
  shirtNo: number | null;
  team: string | null;
}) => dots(player.memberNo, player.shirtNo !== null && `#${player.shirtNo}`, player.team);

/** What the coach wrote. */
export function ReportFacts({ report }: { report: InjuryReport }) {
  const { t } = useTranslation();
  const format = useFormat();
  return (
    <Facts
      items={[
        [t('report.when'), format.moment(report.happenedAt)],
        [t('report.during'), report.during],
        [t('report.area'), injuryName(report, t)],
        [t('report.pain'), t('report.painLevel', { level: report.painLevel })],
        [t('report.description'), report.description],
      ]}
    />
  );
}
