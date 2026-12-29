'use client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { api } from '@/lib/client';
import { homeOf, safeNext, useFormat, useSession } from '@/lib/session';
import { Button, Card, Chip, Empty, Failure, PageHead } from '@/ui/kit';
import { Pages } from '@/ui/Pages';

export default function Notifications() {
  const { t } = useTranslation();
  const format = useFormat();
  const role = useSession().data?.role;
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['notifications'] });
  const read = useMutation({ mutationFn: api.notifications.read, onSuccess: refresh });
  const readAll = useMutation({ mutationFn: api.notifications.readAll, onSuccess: refresh });
  return (
    <>
      <PageHead
        trail={role ? [{ label: t(`roles.${role}`), href: homeOf(role) }] : []}
        title={t('notifications.title')}
        subtitle={t('notifications.subtitle')}
      >
        <Button variant="outline" busy={readAll.isPending} onClick={() => readAll.mutate()}>
          {t('notifications.readAll')}
        </Button>
      </PageHead>
      <Card title={t('notifications.latest')}>
        <Failure error={readAll.error ?? read.error} />
        <Pages
          queryKey={['notifications', 'pages']}
          load={api.notifications.list}
          empty={<Empty title={t('notifications.none')} text={t('notifications.noneText')} />}
        >
          {(items) => (
            <ul className="items">
              {items.map((item) => {
                const href = safeNext(item.deepLink);
                return (
                  <li key={item.id} className="split">
                    <span>
                      {href ? (
                        <Link href={href} onClick={() => !item.read && read.mutate(item.id)}>
                          <b>{item.title}</b>
                        </Link>
                      ) : (
                        <b>{item.title}</b>
                      )}
                      <span className="block">{item.body}</span>
                      <span className="small muted">{format.moment(item.createdAt)}</span>
                    </span>
                    {item.read ? null : (
                      <span className="actions">
                        <Chip tone="blue">{t('notifications.new')}</Chip>
                        {href ? null : (
                          <Button variant="quiet" onClick={() => read.mutate(item.id)}>
                            {t('notifications.read')}
                          </Button>
                        )}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Pages>
      </Card>
    </>
  );
}
