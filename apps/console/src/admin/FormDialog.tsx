'use client';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Dialog, Failure } from '@/ui/kit';

/** A form over the page, with its buttons and what went wrong. */
export function FormDialog({
  title,
  error,
  busy,
  onSubmit,
  onClose,
  children,
}: {
  title: string;
  error: unknown;
  busy: boolean;
  onSubmit: () => unknown;
  onClose: () => void;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <Dialog title={title} onClose={onClose}>
      <form
        className="form"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void onSubmit();
        }}
      >
        {children}
        <Failure error={error} />
        <div className="actions">
          <Button type="submit" busy={busy}>
            {t('common.save')}
          </Button>
          <Button variant="outline" onClick={onClose}>
            {t('common.cancel')}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
