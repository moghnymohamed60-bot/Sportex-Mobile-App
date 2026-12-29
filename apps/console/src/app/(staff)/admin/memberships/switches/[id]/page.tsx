'use client';
import { documentTypes, type SwitchReviewDetail } from '@sportex/shared';
import { useQuery } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ReviewButtons, StatusChip, useReview } from '@/admin/review';
import { api } from '@/lib/client';
import { useFormat } from '@/lib/session';
import { Icon } from '@/ui/Icon';
import { Button, ButtonLink, Card, Empty, Facts, Failure, Loaded, PageHead } from '@/ui/kit';

export default function SwitchRequest() {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const query = useQuery({
    queryKey: ['admin', 'switch', id],
    queryFn: () => api.admin.switchRequest(id),
    // Every load is recorded as a look at identity papers, so there is none without a reason.
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });
  return (
    <Loaded query={query}>
      {(data) => (
        <>
          <PageHead
            trail={[
              { label: t('admin.trail'), href: '/admin' },
              { label: t('memberships.title'), href: '/admin/memberships?tab=switches' },
            ]}
            here={t('switches.review')}
            title={t('switches.reviewOf', { name: data.member.fullName })}
            subtitle={t('switches.subtitle')}
          >
            <ButtonLink variant="outline" href="/admin/memberships?tab=switches">
              {t('switches.back')}
            </ButtonLink>
          </PageHead>
          <div className="columns main-first">
            <Papers files={data.files} reload={() => void query.refetch()} />
            <Decision data={data} />
          </div>
        </>
      )}
    </Loaded>
  );
}

function Papers({ files, reload }: { files: SwitchReviewDetail['files']; reload: () => void }) {
  const { t } = useTranslation();
  const [chosen, setChosen] = useState<string | null>(null);
  /** The link of a paper works for a few minutes. */
  const [expired, setExpired] = useState<string | null>(null);
  const file = files.find(({ id }) => id === chosen) ?? files[0];
  return (
    <Card
      title={t('switches.papers')}
      note={t('switches.papersNote', { count: files.length, total: documentTypes.length })}
    >
      {file ? (
        <>
          <figure className="paper">
            {file.mimeType === 'application/pdf' ? (
              <a className="button" href={file.url} target="_blank" rel="noreferrer">
                {t('switches.openPdf')}
              </a>
            ) : expired === file.url ? (
              <Button variant="outline" onClick={reload}>
                {t('switches.reload')}
              </Button>
            ) : (
              <img
                src={file.url}
                alt={t(`documents.${file.type}`)}
                onError={() => setExpired(file.url)}
              />
            )}
            <figcaption className="small strong">
              {t(`documents.${file.type}`)}, {file.fileName}
            </figcaption>
          </figure>
          <ul className="papers">
            {files.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  aria-pressed={item.id === file.id}
                  onClick={() => setChosen(item.id)}
                >
                  <Icon name="file" size={22} />
                  {t(`documents.${item.type}`)}
                </button>
              </li>
            ))}
          </ul>
          <p className="small muted">{t('switches.checkPapers')}</p>
        </>
      ) : (
        <Empty title={t('switches.noPapers')} />
      )}
    </Card>
  );
}

function Decision({ data }: { data: SwitchReviewDetail }) {
  const { t } = useTranslation();
  const format = useFormat();
  const { member } = data;
  const review = useReview(api.admin.reviewSwitch, {
    approved: t('switches.approved', { name: member.fullName }),
    refused: t('switches.refused'),
  });
  return (
    <Card
      title={member.fullName}
      note={t('players.member', { number: member.memberNo, age: member.age })}
      aside={<StatusChip status={data.status} />}
    >
      <Facts
        tight
        items={[
          [t('switches.current'), t('memberTypes.AFFILIATE')],
          [t('switches.requested'), t('memberTypes.MAIN')],
          [t('switches.birthDate'), format.date(member.birthDate)],
          [t('switches.submitted'), format.date(data.submittedAt)],
          [t('switches.reference'), data.reference],
          [t('review.reason'), data.note],
        ]}
      />
      {data.status === 'PENDING' ? (
        <div className="stack">
          <p className="alert info">{t('switches.effect')}</p>
          <Failure error={review.error} />
          <ReviewButtons id={data.id} name={member.fullName} review={review} />
        </div>
      ) : null}
    </Card>
  );
}
