'use client';
import type { RequestKind } from '@sportex/shared';
import { useTranslation } from 'react-i18next';
import { firstName } from '@/lib/format';
import { useOverview } from '@/lib/live';
import { useFormat } from '@/lib/session';
import { ButtonLink, Card, Chip, Empty, Loaded, PageHead, Stat, Table, type Tone } from '@/ui/kit';

const kinds: Record<RequestKind, { tone: Tone; href: (id: string) => string }> = {
  REGISTRATION: { tone: 'lime', href: () => '/admin/players' },
  VISITOR: { tone: 'blue', href: () => '/admin/visitors' },
  SWITCH: { tone: 'amber', href: (id) => `/admin/memberships/switches/${id}` },
  RENEWAL: { tone: 'grey', href: () => '/admin/memberships' },
};

export default function AdminOverview() {
  const { t } = useTranslation();
  const format = useFormat();
  return (
    <Loaded query={useOverview()}>
      {({ now, admin, activeMembers, waiting, requests, today }) => (
        <>
          <PageHead
            trail={[]}
            here={t('admin.trail')}
            title={t(`greeting.${format.hour(now) < 12 ? 'morning' : 'day'}`, {
              name: firstName(admin.fullName),
            })}
            subtitle={t('admin.subtitle', { day: format.longDay(now) })}
          />
          <div className="stats">
            <Stat
              label={t('admin.activeMembers')}
              value={activeMembers}
              hint={t('admin.activeMembersHint')}
              icon="users"
            />
            <Stat
              label={t('admin.visitors')}
              value={waiting.VISITOR}
              hint={t('admin.visitorsHint')}
              icon="qr"
              href="/admin/visitors"
            />
            <Stat
              label={t('admin.registrations')}
              value={waiting.REGISTRATION}
              hint={t('admin.registrationsHint')}
              icon="calendar"
              tone="lime"
              href="/admin/players"
            />
            <Stat
              label={t('admin.memberships')}
              value={waiting.SWITCH + waiting.RENEWAL}
              hint={t('admin.membershipsHint')}
              icon="card"
              tone="amber"
              href={waiting.RENEWAL ? '/admin/memberships' : '/admin/memberships?tab=switches'}
            />
          </div>
          <div className="columns main-first">
            <Card title={t('admin.requests')} note={t('admin.requestsNote')}>
              {requests.length ? (
                <Table columns={[t('admin.request'), t('admin.from'), t('admin.type'), '']}>
                  {requests.map((item) => (
                    <tr key={item.id}>
                      <td>
                        {item.title}
                        <small>{format.day(item.at)}</small>
                      </td>
                      <td>{item.from}</td>
                      <td>
                        <Chip tone={kinds[item.kind].tone}>{t(`kinds.${item.kind}`)}</Chip>
                      </td>
                      <td>
                        <div className="actions">
                          <ButtonLink
                            variant="outline"
                            href={kinds[item.kind].href(item.id)}
                            aria-label={t('admin.reviewOne', { title: item.title })}
                          >
                            {t('admin.review')}
                          </ButtonLink>
                        </div>
                      </td>
                    </tr>
                  ))}
                </Table>
              ) : (
                <Empty title={t('admin.nothing')} text={t('admin.nothingText')} />
              )}
            </Card>
            <Card title={t('admin.today')}>
              {today.length ? (
                <ul className="agenda">
                  {today.map((item) => (
                    <li key={item.id}>
                      <time dateTime={item.at}>{format.time(item.at)}</time>
                      <span>
                        <b className="block">{item.title}</b>
                        <span className="small muted">{item.place}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted">{t('admin.noToday')}</p>
              )}
            </Card>
          </div>
        </>
      )}
    </Loaded>
  );
}
