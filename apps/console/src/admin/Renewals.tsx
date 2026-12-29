'use client';
import type { DeskRenewal } from '@sportex/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '@/lib/client';
import { pounds } from '@/lib/format';
import { useFormat } from '@/lib/session';
import { Button, Card, Dialog, Empty, Failure, Loaded, Table } from '@/ui/kit';
import { useToast } from '@/ui/Toast';

/** Renewals that members want to pay at the desk of the club. */
export function Renewals() {
  const { t } = useTranslation();
  const format = useFormat();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [paying, setPaying] = useState<DeskRenewal | null>(null);
  const query = useQuery({ queryKey: ['admin', 'renewals'], queryFn: api.admin.renewals });
  const received = useMutation({
    mutationFn: (item: DeskRenewal) => api.admin.renewalReceived(item.id),
    onSuccess: (_, item) => {
      setPaying(null);
      toast(t('renewals.done', { name: item.paidBy }));
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['admin'] }),
  });
  return (
    <Card title={t('renewals.title')} note={t('renewals.note')}>
      <Loaded query={query}>
        {({ items }) =>
          items.length ? (
            <Table
              columns={[
                t('renewals.payer'),
                t('renewals.people'),
                t('renewals.amount'),
                t('renewals.requested'),
                '',
              ]}
            >
              {items.map((item) => (
                <tr key={item.id}>
                  <td>
                    <b>{item.paidBy}</b>
                    <small>{t('renewals.member', { number: item.memberNo })}</small>
                  </td>
                  <td>
                    {item.people.map((person) => (
                      <span className="block" key={person.fullName}>
                        {person.fullName}, {person.plan}
                      </span>
                    ))}
                  </td>
                  <td>{t('common.money', { amount: pounds(item.amountPiastres) })}</td>
                  <td>{format.day(item.requestedAt)}</td>
                  <td>
                    <div className="actions">
                      <Button
                        aria-label={t('renewals.receivedFrom', { name: item.paidBy })}
                        onClick={() => {
                          received.reset();
                          setPaying(item);
                        }}
                      >
                        {t('renewals.received')}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </Table>
          ) : (
            <Empty title={t('renewals.none')} text={t('renewals.noneText')} />
          )
        }
      </Loaded>
      {paying ? (
        <Dialog title={t('renewals.confirmTitle')} onClose={() => setPaying(null)}>
          <p>
            {t('renewals.confirm', {
              amount: t('common.money', { amount: pounds(paying.amountPiastres) }),
              name: paying.paidBy,
            })}
          </p>
          <div className="form">
            <Failure error={received.error} />
            <div className="actions">
              <Button busy={received.isPending} onClick={() => received.mutate(paying)}>
                {t('renewals.received')}
              </Button>
              <Button variant="outline" onClick={() => setPaying(null)}>
                {t('common.cancel')}
              </Button>
            </div>
          </div>
        </Dialog>
      ) : null}
    </Card>
  );
}
