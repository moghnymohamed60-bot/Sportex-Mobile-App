'use client';
import { documentTypes } from '@sportex/shared';
import { useTranslation } from 'react-i18next';
import { api } from '@/lib/client';
import { useFormat } from '@/lib/session';
import { ButtonLink, Card, Empty, Table } from '@/ui/kit';
import { Pages } from '@/ui/Pages';
import { reviewViews, StatusChip } from './review';

/** Requests to become a main member. The waiting ones come first. */
export function Switches() {
  const { t } = useTranslation();
  const format = useFormat();
  return (
    <div className="stack">
      {reviewViews.map((view) => (
        <Card key={view} title={t(`switches.${view}`)}>
          <Pages
            queryKey={['admin', 'switches', view]}
            load={(cursor) => api.admin.switches(view, cursor)}
            empty={<Empty title={t(`switches.no.${view}`)} />}
          >
            {(items) => (
              <Table
                columns={[
                  t('switches.member'),
                  t('switches.age'),
                  t('switches.submitted'),
                  t('switches.documents'),
                  t('switches.status'),
                  '',
                ]}
              >
                {items.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <b>{item.member.fullName}</b>
                      <small>{t('renewals.member', { number: item.member.memberNo })}</small>
                    </td>
                    <td>{item.member.age}</td>
                    <td>{format.date(item.submittedAt)}</td>
                    <td>
                      {t('switches.documentsOf', {
                        count: item.documents,
                        total: documentTypes.length,
                      })}
                    </td>
                    <td>
                      <StatusChip status={item.status} />
                    </td>
                    <td>
                      <div className="actions">
                        <ButtonLink
                          variant={view === 'PENDING' ? 'primary' : 'outline'}
                          href={`/admin/memberships/switches/${item.id}`}
                          aria-label={t('admin.reviewOne', { title: item.member.fullName })}
                        >
                          {t(view === 'PENDING' ? 'admin.review' : 'switches.view')}
                        </ButtonLink>
                      </div>
                    </td>
                  </tr>
                ))}
              </Table>
            )}
          </Pages>
        </Card>
      ))}
    </div>
  );
}
