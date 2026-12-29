'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { ClearanceChip, injuryName, playerLine, ReportFacts, StageChip } from '@/doctor/bits';
import { api } from '@/lib/client';
import { useDesk } from '@/lib/live';
import { useFormat } from '@/lib/session';
import { Button, ButtonLink, Card, Failure, Loaded, PageHead } from '@/ui/kit';

/** What the coach reported, before the doctor starts on it. */
export default function Report() {
  const { t } = useTranslation();
  const format = useFormat();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { id } = useParams<{ id: string }>();
  const report = useQuery({
    queryKey: ['doctor', 'report', id],
    queryFn: () => api.doctor.report(id),
  });
  const reports = useDesk().data?.queue.filter((item) => item.stage === 'NEW' && item.reportId);
  const start = useMutation({
    mutationFn: () => api.doctor.start(id),
    onSuccess: (opened) => {
      queryClient.setQueryData(['doctor', 'case', opened.id], opened);
      void queryClient.invalidateQueries({ queryKey: ['doctor'] });
      router.push(`/doctor/cases/${opened.id}`);
    },
  });
  return (
    <>
      <PageHead
        trail={[
          { label: t('desk.trail'), href: '/doctor' },
          { label: t('inbox.title'), href: '/doctor/cases' },
        ]}
        title={t('report.title')}
        subtitle={t('report.subtitle')}
      />
      <div className="columns side-first">
        <Card title={t('report.waiting')}>
          {reports?.length ? (
            <ul className="stack">
              {reports.map((item) => (
                <li key={item.reportId}>
                  <Link
                    className="pick"
                    href={`/doctor/reports/${item.reportId}`}
                    aria-current={item.reportId === id ? 'page' : undefined}
                  >
                    <span>
                      <b>{item.player.name}</b>
                      <small>
                        {item.injury ? injuryName(item.injury, t) : null} • {format.day(item.at)}
                      </small>
                    </span>
                    <StageChip stage={item.stage} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">{t('report.noneWaiting')}</p>
          )}
        </Card>
        <Loaded query={report}>
          {(data) => (
            <Card
              title={t('report.from', { coach: data.coach })}
              note={t('report.sent', { at: format.moment(data.sentAt) })}
              aside={<ClearanceChip status={data.clearance} />}
            >
              <p>
                <b>{data.player.name}</b>
              </p>
              <p className="muted small">{playerLine(data.player)}</p>
              <ReportFacts report={data} />
              <div className="stack">
                <Failure error={start.error} />
                <div className="actions">
                  {data.caseId ? (
                    <ButtonLink href={`/doctor/cases/${data.caseId}`}>
                      {t('report.openCase')}
                    </ButtonLink>
                  ) : (
                    <Button busy={start.isPending} onClick={() => start.mutate()}>
                      {t('report.start')}
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          )}
        </Loaded>
      </div>
    </>
  );
}
