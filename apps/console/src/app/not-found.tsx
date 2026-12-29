'use client';
import { useTranslation } from 'react-i18next';
import { ButtonLink, Empty } from '@/ui/kit';

export default function NotFound() {
  const { t } = useTranslation();
  return (
    <main className="wide">
      <title>{t('common.pageTitle', { title: t('common.notFound') })}</title>
      <div className="card">
        <Empty title={t('common.notFound')} text={t('common.notFoundText')}>
          <ButtonLink href="/">{t('common.toStart')}</ButtonLink>
        </Empty>
      </div>
    </main>
  );
}
