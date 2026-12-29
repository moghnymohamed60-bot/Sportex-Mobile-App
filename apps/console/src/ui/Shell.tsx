'use client';
import type { Role } from '@sportex/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { api, logout } from '@/lib/client';
import { dots, initials } from '@/lib/format';
import { homeOf, useSession } from '@/lib/session';
import { Icon } from './Icon';
import { Loaded, Loading } from './kit';
import { Logo } from './Logo';
import { useToast } from './Toast';
import { errorMessage } from '@/lib/error-message';

type Tab = 'overview' | 'inbox' | 'players' | 'memberships' | 'visitors' | 'facilities' | 'trips';
const tabs: Partial<Record<Role, { key: Tab | 'news' | 'gate'; href: string }[]>> = {
  DOCTOR: [
    { key: 'overview', href: '/doctor' },
    { key: 'inbox', href: '/doctor/cases' },
  ],
  ADMIN: [
    { key: 'overview', href: '/admin' },
    { key: 'players', href: '/admin/players' },
    { key: 'memberships', href: '/admin/memberships' },
    { key: 'visitors', href: '/admin/visitors' },
    { key: 'gate', href: '/gate' },
    { key: 'facilities', href: '/admin/facilities' },
    { key: 'trips', href: '/admin/trips' },
    { key: 'news', href: '/admin/news' },
  ],
  GATE: [{ key: 'gate', href: '/gate' }],
};

const mayOpen = (role: Role, path: string) =>
  path.startsWith('/doctor')
    ? role === 'DOCTOR'
    : path.startsWith('/admin')
      ? role === 'ADMIN'
      : path.startsWith('/gate')
        ? role === 'GATE' || role === 'ADMIN'
        : true;

/** The bar, the tabs of the role and the page. The API checks the role again on every call. */
export function Shell({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const path = usePathname();
  const router = useRouter();
  const toast = useToast();
  const queryClient = useQueryClient();
  const session = useSession();
  const user = session.data;
  const allowed = !!user && mayOpen(user.role, path);
  useEffect(() => {
    if (user && !allowed) router.replace(homeOf(user.role));
  }, [user, allowed, router]);

  const news = useQuery({
    queryKey: ['notifications'],
    queryFn: () => api.notifications.list(),
    enabled: !!user,
    refetchInterval: 60_000,
  });
  const leave = useMutation({
    mutationFn: logout,
    onSuccess: () => {
      router.replace('/login');
      queryClient.clear();
    },
    onError: (error) => toast(errorMessage(error, t)),
  });

  if (!user) {
    return (
      <main className="wide">
        <Loaded query={session}>{() => null}</Loaded>
      </main>
    );
  }
  const unread = news.data?.unread ?? 0;
  const mine = tabs[user.role] ?? [];
  // The longest address that fits, so that Overview is not marked on every page.
  const current = mine
    .filter(({ href }) => path === href || path.startsWith(`${href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0];
  const inCase = path.startsWith('/doctor/reports/');
  return (
    <>
      <a className="skip" href="#content">
        {t('shell.skip')}
      </a>
      <header>
        <div className="bar">
          <div className="wide">
            <Link className="home" href={homeOf(user.role)} aria-label={t('shell.home')}>
              <Logo />
            </Link>
            <span className="role">{t(`roles.${user.role}`)}</span>
            <div className="person">
              <span className="avatar" aria-hidden>
                {initials(user.fullName)}
              </span>
              <span>
                <b>{user.fullName}</b>
                {dots(user.staffNo, user.club.name)}
              </span>
            </div>
            <Link
              className="bell"
              href="/notifications"
              aria-label={t('shell.notifications', { count: unread })}
            >
              <Icon name="bell" size={22} />
              {unread ? <span aria-hidden>{unread > 99 ? '99+' : unread}</span> : null}
            </Link>
            <button
              type="button"
              className="logout"
              disabled={leave.isPending}
              onClick={() => leave.mutate()}
            >
              {t('shell.logout')}
            </button>
          </div>
        </div>
        <nav className="tabs" aria-label={t('shell.tabs')}>
          <ul className="wide">
            {mine.map(({ key, href }) => {
              const active = inCase ? key === 'inbox' : href === current?.href;
              return (
                <li key={key}>
                  <Link href={href} aria-current={active ? 'page' : undefined}>
                    {t(`tabs.${key}`)}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </header>
      <main id="content" className="wide" tabIndex={-1}>
        {allowed ? children : <Loading />}
      </main>
    </>
  );
}
