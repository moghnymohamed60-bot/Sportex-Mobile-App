'use client';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { CaseTable } from '@/doctor/CaseTable';
import { api } from '@/lib/client';
import { useDesk } from '@/lib/live';
import { Card, Empty, Loaded, PageHead, Switcher } from '@/ui/kit';
import { Pages } from '@/ui/Pages';

function Inbox() {
  const { t } = useTranslation();
  const closed = useSearchParams().get('state') === 'closed';
  const desk = useDesk();
  return (
    <>
      <PageHead
        trail={[{ label: t('desk.trail'), href: '/doctor' }]}
        title={t('inbox.title')}
        subtitle={t('inbox.subtitle')}
      />
      <Switcher
        label={t('inbox.switch')}
        current={closed ? 'closed' : 'open'}
        items={[
          {
            key: 'open',
            label: t('inbox.open'),
            href: '/doctor/cases',
            count: desk.data?.queue.length,
          },
          { key: 'closed', label: t('inbox.closed'), href: '/doctor/cases?state=closed' },
        ]}
      />
      {closed ? (
        <Pages
          queryKey={['doctor', 'closed']}
          load={(cursor) => api.doctor.cases('CLOSED', cursor)}
          empty={
            <Card title={t('inbox.closed')}>
              <Empty title={t('inbox.noClosed')} />
            </Card>
          }
        >
          {(items) => (
            <Card title={t('inbox.closed')} note={t('inbox.closedNote')}>
              <CaseTable items={items} />
            </Card>
          )}
        </Pages>
      ) : (
        <Loaded query={desk}>
          {({ queue }) => (
            <Card title={t('inbox.open')} note={t('desk.queueNote')}>
              {queue.length ? (
                <CaseTable items={queue} />
              ) : (
                <Empty title={t('desk.nothing')} text={t('desk.nothingText')} />
              )}
            </Card>
          )}
        </Loaded>
      )}
    </>
  );
}

export default function InboxPage() {
  return (
    <Suspense>
      <Inbox />
    </Suspense>
  );
}
