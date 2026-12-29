import type { ReactNode } from 'react';
import { Shell } from '@/ui/Shell';

export default function StaffLayout({ children }: { children: ReactNode }) {
  return <Shell>{children}</Shell>;
}
