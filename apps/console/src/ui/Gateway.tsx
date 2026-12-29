'use client';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Logo } from './Logo';

/** The page around everything that happens before the login. */
export function Gateway({ title, children }: { title: string; children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <main className="gateway">
      <title>{t('common.pageTitle', { title })}</title>
      <i className="shape" />
      <i className="shape" />
      <i className="shape" />
      <Logo tagline={t('gateway.tagline')} />
      <h1>{t('gateway.title')}</h1>
      <p>{t('gateway.subtitle')}</p>
      {children}
    </main>
  );
}
