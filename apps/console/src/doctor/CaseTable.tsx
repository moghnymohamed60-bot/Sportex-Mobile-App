'use client';
import type { CaseItem } from '@sportex/shared';
import { useTranslation } from 'react-i18next';
import { dots } from '@/lib/format';
import { useFormat } from '@/lib/session';
import { ButtonLink, Chip, Table } from '@/ui/kit';
import { ClearanceChip, injuryName, playerLine, StageChip } from './bits';

export const caseHref = (item: CaseItem) =>
  item.caseId ? `/doctor/cases/${item.caseId}` : `/doctor/reports/${item.reportId}`;

export function CaseTable({ items }: { items: CaseItem[] }) {
  const { t } = useTranslation();
  const format = useFormat();
  return (
    <Table
      columns={[
        t('cases.player'),
        t('cases.injury'),
        t('cases.date'),
        t('cases.stage'),
        t('cases.clearance'),
        '',
      ]}
    >
      {items.map((item) => {
        const { player, injury, diagnosis, coach, stage } = item;
        return (
          <tr key={item.caseId ?? item.reportId}>
            <td>
              <b>{player.name}</b>
              <small>{playerLine(player)}</small>
            </td>
            <td>
              {diagnosis ?? (injury ? injuryName(injury, t) : t('cases.noDiagnosis'))}
              {coach ? <small>{t('cases.from', { coach })}</small> : null}
            </td>
            <td>{format.day(item.at)}</td>
            <td>
              <StageChip stage={stage} />{' '}
              {item.questions ? (
                <Chip tone="amber">{t('cases.questions', { count: item.questions })}</Chip>
              ) : null}
            </td>
            <td>
              <ClearanceChip status={item.clearance} />
            </td>
            <td>
              <div className="actions">
                <ButtonLink
                  variant="outline"
                  href={caseHref(item)}
                  aria-label={dots(t(stage === 'NEW' ? 'cases.review' : 'cases.open'), player.name)}
                >
                  {t(stage === 'NEW' ? 'cases.review' : 'cases.open')}
                </ButtonLink>
              </div>
            </td>
          </tr>
        );
      })}
    </Table>
  );
}
