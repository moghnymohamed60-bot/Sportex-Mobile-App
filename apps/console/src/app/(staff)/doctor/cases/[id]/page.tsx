'use client';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { playerLine, ReportFacts, StageChip } from '@/doctor/bits';
import { ClearanceCard } from '@/doctor/ClearanceCard';
import { DiagnosisCard } from '@/doctor/DiagnosisCard';
import { PlanCard } from '@/doctor/PlanCard';
import { QuestionsCard } from '@/doctor/QuestionsCard';
import { api } from '@/lib/client';
import { useFormat } from '@/lib/session';
import { Card, Chip, Facts, Loaded, PageHead } from '@/ui/kit';

export default function CasePage() {
  const { t } = useTranslation();
  const format = useFormat();
  const { id } = useParams<{ id: string }>();
  const query = useQuery({ queryKey: ['doctor', 'case', id], queryFn: () => api.doctor.case(id) });
  return (
    <Loaded query={query}>
      {(data) => {
        const { player, report, history, stage } = data;
        const repeats = history.filter((one) => one.sameArea).length;
        return (
          <>
            <PageHead
              trail={[
                { label: t('desk.trail'), href: '/doctor' },
                { label: t('inbox.title'), href: '/doctor/cases' },
              ]}
              here={player.name}
              title={t(stage === 'CLOSED' ? 'case.closedTitle' : 'case.title')}
              subtitle={t('case.subtitle')}
            >
              <StageChip stage={stage} />
            </PageHead>
            <div className="columns side-first" key={data.id}>
              <div className="stack">
                <Card title={player.name} note={playerLine(player)}>
                  <Facts
                    tight
                    items={[
                      [t('case.age'), player.age],
                      [t('case.opened'), format.date(data.openedAt)],
                      [t('case.closed'), data.closedAt && format.date(data.closedAt)],
                    ]}
                  />
                </Card>
                <ClearanceCard data={data} />
                {report ? (
                  <Card
                    title={t('report.from', { coach: report.coach })}
                    note={t('report.sent', { at: format.moment(report.sentAt) })}
                  >
                    <ReportFacts report={report} />
                  </Card>
                ) : null}
                <Card title={t('case.history')}>
                  {repeats ? (
                    <p className="alert lime">{t('case.repeat', { count: repeats })}</p>
                  ) : null}
                  {history.length ? (
                    <ul className="items">
                      {history.map((one) => (
                        <li key={one.id} className="split">
                          <Link className="link" href={`/doctor/cases/${one.id}`}>
                            {one.diagnosis ?? t('cases.noDiagnosis')}, {format.date(one.openedAt)}
                          </Link>
                          {one.sameArea ? <Chip tone="lime">{t('case.sameArea')}</Chip> : null}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="muted">{t('case.noHistory')}</p>
                  )}
                </Card>
              </div>
              <div className="stack">
                <QuestionsCard items={data.questions} />
                <DiagnosisCard data={data} />
                <PlanCard key={data.plan?.id ?? 'new'} data={data} />
              </div>
            </div>
          </>
        );
      }}
    </Loaded>
  );
}
