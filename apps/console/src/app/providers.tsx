'use client';
import { QueryClientProvider } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { I18nextProvider } from 'react-i18next';
import { i18n } from '@/i18n';
import { createQueryClient } from '@/lib/query-client';
import { ToastProvider } from '@/ui/Toast';

export function Providers({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [client] = useState(() =>
    createQueryClient(() => {
      const { pathname, search } = window.location;
      if (pathname === '/login') return;
      client.clear();
      router.replace(`/login?next=${encodeURIComponent(pathname + search)}`);
    }),
  );
  return (
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={client}>
        <ToastProvider>{children}</ToastProvider>
      </QueryClientProvider>
    </I18nextProvider>
  );
}
