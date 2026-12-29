'use client';
import { useSearchParams } from 'next/navigation';
import { Suspense, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useOverview } from '@/lib/live';
import type { RequestKind } from '@sportex/shared';
import { PageHead, Switcher } from '@/ui/kit';
import { reviewViews, viewOf } from './review';

type View = (typeof reviewViews)[number];
interface Props {
  title: string;
  subtitle: string;
  path: string;
  kind: RequestKind;
  action?: ReactNode;
  children: (view: View) => ReactNode;
}

/** Requests of one kind, by the answer they got. The chosen view is in the address. */
export const ReviewPage = (props: Props) => (
  <Suspense>
    <Views {...props} />
  </Suspense>
);

function Views({ title, subtitle, path, kind, action, children }: Props) {
  const { t } = useTranslation();
  const view = viewOf(useSearchParams().get('status'));
  const waiting = useOverview().data?.waiting[kind];
  return (
    <>
      <PageHead
        trail={[{ label: t('admin.trail'), href: '/admin' }]}
        title={title}
        subtitle={subtitle}
      >
        {action}
      </PageHead>
      <Switcher
        label={t('review.views')}
        current={view}
        items={reviewViews.map((key) => ({
          key,
          label: t(`status.${key}`),
          href: key === 'PENDING' ? path : `${path}?status=${key.toLowerCase()}`,
          count: key === 'PENDING' ? waiting : undefined,
        }))}
      />
      {children(view)}
    </>
  );
}
