'use client';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { api } from '@/lib/client';
import { useFormat } from '@/lib/session';
import { Card, Chip, Empty, Loaded, Table } from '@/ui/kit';

export const entriesKey = ['gate', 'entries'] as const;

/** Who came to the gate, and what was decided. */
export function Entries() {
  const { t } = useTranslation();
  const format = useFormat();
  const query = useQuery({ queryKey: entriesKey, queryFn: api.gate.entries });
  return (
    <Card title={t('entries.title')}>
      <Loaded query={query}>
        {({ items }) =>
          items.length ? (
            <Table
              columns={[
                t('entries.visitor'),
                t('entries.host'),
                t('entries.time'),
                t('entries.decision'),
              ]}
            >
              {items.map((item) => (
                <tr key={item.id}>
                  <td>{item.visitor}</td>
                  <td>{item.host}</td>
                  <td>{format.moment(item.at)}</td>
                  <td>
                    <Chip tone={item.admitted ? 'blue' : 'red'}>
                      {t(item.admitted ? 'entries.admitted' : 'entries.denied')}
                    </Chip>
                    <small>{item.reason}</small>
                  </td>
                </tr>
              ))}
            </Table>
          ) : (
            <Empty title={t('entries.none')} />
          )
        }
      </Loaded>
    </Card>
  );
}
