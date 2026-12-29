'use client';
import { saveCourtSchema, type AdminCourt, type SaveCourtInput } from '@sportex/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { FormDialog } from '@/admin/FormDialog';
import { useSave } from '@/admin/use-save';
import { api } from '@/lib/client';
import { number, piastres, schemaResolver } from '@/lib/form';
import { pounds } from '@/lib/format';
import {
  Button,
  Card,
  Checkbox,
  Chip,
  Empty,
  Loaded,
  PageHead,
  Select,
  Table,
  TextField,
} from '@/ui/kit';

const clock = (hour: number) => `${String(hour).padStart(2, '0')}:00`;

export default function Facilities() {
  const { t } = useTranslation();
  const query = useQuery({ queryKey: ['admin', 'courts'], queryFn: api.admin.courts });
  const [editing, setEditing] = useState<AdminCourt | 'new' | null>(null);
  return (
    <>
      <PageHead
        trail={[{ label: t('admin.trail'), href: '/admin' }]}
        title={t('courts.title')}
        subtitle={t('courts.subtitle')}
      >
        <Button onClick={() => setEditing('new')}>{t('courts.add')}</Button>
      </PageHead>
      <Card title={t('courts.list')}>
        <Loaded query={query}>
          {({ items }) =>
            items.length ? (
              <Table
                columns={[
                  t('courts.court'),
                  t('courts.hours'),
                  t('courts.price'),
                  t('courts.upcoming'),
                  t('courts.status'),
                  '',
                ]}
              >
                {items.map((court) => (
                  <tr key={court.id}>
                    <td>
                      <b>{court.name}</b>
                      <small>
                        {t('courts.about', {
                          sport: court.sport,
                          surface: court.surface,
                          players: court.players,
                        })}
                      </small>
                    </td>
                    <td>
                      {t('courts.open', {
                        from: clock(court.opensHour),
                        to: clock(court.closesHour),
                      })}
                    </td>
                    <td>
                      {t('common.money', { amount: pounds(court.pricePiastres) })}
                      <small>
                        {t('courts.deposit', {
                          amount: t('common.money', { amount: pounds(court.depositPiastres) }),
                        })}
                      </small>
                    </td>
                    <td>{court.upcoming}</td>
                    <td>
                      <Chip tone={court.isActive ? 'lime' : 'grey'}>
                        {t(court.isActive ? 'courts.active' : 'courts.hidden')}
                      </Chip>
                    </td>
                    <td>
                      <div className="actions">
                        <Button
                          variant="outline"
                          aria-label={t('common.editOne', { name: court.name })}
                          onClick={() => setEditing(court)}
                        >
                          {t('common.edit')}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </Table>
            ) : (
              <Empty title={t('courts.none')} />
            )
          }
        </Loaded>
      </Card>
      {editing ? (
        <CourtDialog court={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />
      ) : null}
    </>
  );
}

interface Values {
  name: string;
  sport: string;
  surface: string;
  players: string;
  price: string;
  deposit: string;
  opensHour: string;
  closesHour: string;
  isActive: boolean;
}
const renamed: Record<string, string> = { pricePiastres: 'price', depositPiastres: 'deposit' };

function CourtDialog({ court, onClose }: { court: AdminCourt | null; onClose: () => void }) {
  const { t } = useTranslation();
  const form = useForm<Values, unknown, SaveCourtInput>({
    resolver: schemaResolver<Values, SaveCourtInput>(
      saveCourtSchema,
      ({ price, deposit, players, opensHour, closesHour, ...rest }) => ({
        ...rest,
        players: number(players),
        pricePiastres: piastres(price),
        depositPiastres: piastres(deposit),
        opensHour: number(opensHour),
        closesHour: number(closesHour),
      }),
      (path) => renamed[path] ?? path,
    ),
    defaultValues: {
      name: court?.name ?? '',
      sport: court?.sport ?? '',
      surface: court?.surface ?? '',
      players: String(court?.players ?? 4),
      price: court ? String(court.pricePiastres / 100) : '',
      deposit: court ? String(court.depositPiastres / 100) : '',
      opensHour: String(court?.opensHour ?? 8),
      closesHour: String(court?.closesHour ?? 23),
      isActive: court?.isActive ?? true,
    },
  });
  const save = useSave(
    (input: SaveCourtInput) => api.admin.saveCourt(court?.id ?? null, input),
    t('courts.saved'),
    onClose,
  );
  const { register, formState } = form;
  const { errors } = formState;
  const hours = (first: number) =>
    Array.from({ length: 24 }, (_, index) => (
      <option key={index} value={index + first}>
        {clock(index + first)}
      </option>
    ));
  return (
    <FormDialog
      title={t(court ? 'courts.edit' : 'courts.add')}
      error={save.error}
      busy={save.isPending}
      onSubmit={form.handleSubmit((input) => save.mutate(input))}
      onClose={onClose}
    >
      <TextField
        label={t('courts.name')}
        maxLength={100}
        error={errors.name?.message}
        {...register('name')}
      />
      <div className="row">
        <TextField
          label={t('courts.sport')}
          maxLength={100}
          error={errors.sport?.message}
          {...register('sport')}
        />
        <TextField
          label={t('courts.surface')}
          maxLength={100}
          error={errors.surface?.message}
          {...register('surface')}
        />
        <TextField
          label={t('courts.players')}
          type="number"
          min={2}
          max={30}
          error={errors.players?.message}
          {...register('players')}
        />
      </div>
      <div className="row">
        <TextField
          label={t('courts.priceEgp')}
          type="number"
          min={1}
          step="0.01"
          error={errors.price?.message}
          {...register('price')}
        />
        <TextField
          label={t('courts.depositEgp')}
          type="number"
          min={1}
          step="0.01"
          error={errors.deposit?.message}
          {...register('deposit')}
        />
      </div>
      <div className="row">
        <Select
          label={t('courts.opens')}
          error={errors.opensHour?.message}
          {...register('opensHour')}
        >
          {hours(0)}
        </Select>
        <Select
          label={t('courts.closes')}
          error={errors.closesHour?.message}
          {...register('closesHour')}
        >
          {hours(1)}
        </Select>
      </div>
      <Checkbox label={t('courts.bookable')} {...register('isActive')} />
      {court?.upcoming ? (
        <p className="alert info">{t('courts.keeps', { count: court.upcoming })}</p>
      ) : null}
    </FormDialog>
  );
}
