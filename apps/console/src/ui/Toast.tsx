'use client';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from './kit';

const ToastContext = createContext<(text: string) => void>(() => undefined);
/** Says what has just happened, at the bottom of the page. */
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const [toast, setToast] = useState<{ text: string; at: number } | null>(null);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 8000);
    return () => clearTimeout(timer);
  }, [toast]);
  return (
    <ToastContext value={(text) => setToast({ text, at: Date.now() })}>
      {children}
      <div className="toast" role="status">
        {toast ? (
          <div className="wide">
            {toast.text}
            <Button onClick={() => setToast(null)}>{t('common.ok')}</Button>
          </div>
        ) : null}
      </div>
    </ToastContext>
  );
}
