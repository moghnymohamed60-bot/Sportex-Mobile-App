'use client';
import { useTranslation } from 'react-i18next';
import { ReviewButtons, StatusChip, useReview } from '@/admin/review';
import { ReviewPage } from '@/admin/ReviewPage';
import { api } from '@/lib/client';
import { useFormat } from '@/lib/session';
import { Card, Chip, Empty, Failure, Table } from '@/ui/kit';
import { Pages } from '@/ui/Pages';

export default function Players() {
  const { t } = useTranslation();
  const format = useFormat();
  const review = useReview(api.admin.reviewRegistration, {
    approved: t('players.approved'),
    refused: t('players.refused'),
  });
  return (
    <ReviewPage
      title={t('players.title')}
      subtitle={t('players.subtitle')}
      path="/admin/players"
      kind="REGISTRATION"
    >
      {(view) => (
        <Card title={t(`players.${view}`)}>
          <Failure error={review.error} overrides={{ TEAM_FULL: t('players.full') }} />
          <Pages
            key={view}
            queryKey={['admin', 'registrations', view]}
            load={(cursor) => api.admin.registrations(view, cursor)}
            empty={<Empty title={t(`players.no.${view}`)} />}
          >
            {(items) => (
              <Table
                columns={[
                  t('players.player'),
                  t('players.team'),
                  t('players.places'),
                  t('players.requested'),
                  '',
                ]}
              >
                {items.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <b>{item.member.fullName}</b>
                      <small>
                        {t('players.member', { number: item.member.memberNo, age: item.age })}
                      </small>
                    </td>
                    <td>
                      {item.sport.name}, {item.team.name}{' '}
                      {item.outsideAgeGroup ? (
                        <Chip tone="amber">{t('players.outsideAge')}</Chip>
                      ) : null}
                    </td>
                    <td>
                      {t('players.placesOf', { taken: item.players, capacity: item.capacity })}
                    </td>
                    <td>
                      {format.day(item.requestedAt)}
                      <small>{item.requestedBy}</small>
                    </td>
                    <td>
                      {item.status === 'PENDING' ? (
                        <ReviewButtons id={item.id} name={item.member.fullName} review={review} />
                      ) : (
                        <>
                          <StatusChip status={item.status} />
                          <small>{item.note}</small>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </Table>
            )}
          </Pages>
        </Card>
      )}
    </ReviewPage>
  );
}
