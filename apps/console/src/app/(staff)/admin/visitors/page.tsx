'use client';
import { useTranslation } from 'react-i18next';
import { ReviewButtons, StatusChip, useReview } from '@/admin/review';
import { ReviewPage } from '@/admin/ReviewPage';
import { Entries } from '@/gate/Entries';
import { api } from '@/lib/client';
import { useFormat } from '@/lib/session';
import { Icon } from '@/ui/Icon';
import { ButtonLink, Card, Empty, Failure, Table } from '@/ui/kit';
import { Pages } from '@/ui/Pages';

export default function Visitors() {
  const { t } = useTranslation();
  const format = useFormat();
  const review = useReview(api.admin.reviewVisitor, {
    approved: t('visitors.approved'),
    refused: t('visitors.refused'),
  });
  return (
    <ReviewPage
      title={t('visitors.title')}
      subtitle={t('visitors.subtitle')}
      path="/admin/visitors"
      kind="VISITOR"
      action={
        <ButtonLink href="/gate">
          <Icon name="qr" size={20} />
          {t('visitors.scan')}
        </ButtonLink>
      }
    >
      {(view) => (
        <div className="stack">
          <Card title={t(`visitors.${view}`)}>
            <Failure error={review.error} />
            <Pages
              key={view}
              queryKey={['admin', 'visitors', view]}
              load={(cursor) => api.admin.visitors(view, cursor)}
              empty={<Empty title={t(`visitors.no.${view}`)} />}
            >
              {(items) => (
                <Table
                  columns={[
                    t('visitors.visitor'),
                    t('visitors.invitedBy'),
                    t('visitors.visitDate'),
                    '',
                  ]}
                >
                  {items.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <b>{item.name}</b>
                        <small>
                          {t('visitors.born', {
                            reference: item.reference,
                            day: format.date(item.birthDate),
                          })}
                        </small>
                      </td>
                      <td>
                        {item.invitedBy.fullName}
                        <small>
                          {item.invitedBy.memberUntil
                            ? t('visitors.memberUntil', {
                                number: item.invitedBy.memberNo,
                                day: format.date(item.invitedBy.memberUntil),
                              })
                            : t('visitors.notActive', { number: item.invitedBy.memberNo })}
                        </small>
                      </td>
                      <td>{format.day(item.visitDate)}</td>
                      <td>
                        {item.status === 'PENDING' ? (
                          <ReviewButtons id={item.id} name={item.name} review={review} />
                        ) : (
                          <>
                            <StatusChip status={item.status} />
                            <small>{item.reviewNote}</small>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </Table>
              )}
            </Pages>
          </Card>
          <Entries />
        </div>
      )}
    </ReviewPage>
  );
}
