'use client';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { Plans } from '@/admin/Plans';
import { Renewals } from '@/admin/Renewals';
import { Switches } from '@/admin/Switches';
import { useOverview } from '@/lib/live';
import { PageHead, Switcher } from '@/ui/kit';

const tabs = { renewals: Renewals, switches: Switches, plans: Plans };
type Tab = keyof typeof tabs;

function Memberships() {
  const { t } = useTranslation();
  const tab = useSearchParams().get('tab');
  const current: Tab = tab && Object.hasOwn(tabs, tab) ? (tab as Tab) : 'renewals';
  const waiting = useOverview().data?.waiting;
  const View = tabs[current];
  return (
    <>
      <PageHead
        trail={[{ label: t('admin.trail'), href: '/admin' }]}
        title={t('memberships.title')}
        subtitle={t('memberships.subtitle')}
      />
      <Switcher
        label={t('memberships.views')}
        current={current}
        items={[
          {
            key: 'renewals',
            label: t('memberships.renewals'),
            href: '/admin/memberships',
            count: waiting?.RENEWAL,
          },
          {
            key: 'switches',
            label: t('memberships.switches'),
            href: '/admin/memberships?tab=switches',
            count: waiting?.SWITCH,
          },
          {
            key: 'plans',
            label: t('memberships.plans'),
            href: '/admin/memberships?tab=plans',
          },
        ]}
      />
      <View />
    </>
  );
}

export default function MembershipsPage() {
  return (
    <Suspense>
      <Memberships />
    </Suspense>
  );
}
