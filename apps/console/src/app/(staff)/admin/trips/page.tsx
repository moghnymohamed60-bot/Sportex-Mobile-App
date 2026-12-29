'use client';
import { saveTripSchema, todayIn, type AdminTrip, type SaveTripInput } from '@sportex/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { FormDialog } from '@/admin/FormDialog';
import { useSave } from '@/admin/use-save';
import { api } from '@/lib/client';
import { lines, number, piastres, schemaResolver } from '@/lib/form';
import { pounds } from '@/lib/format';
import { useFormat, useSession } from '@/lib/session';
import {
  Button,
  Card,
  Checkbox,
  Chip,
  Dialog,
  Empty,
  Failure,
  Loaded,
  PageHead,
  Table,
  TextArea,
  TextField,
  type Tone,
} from '@/ui/kit';

const tones: Record<AdminTrip['status'], Tone> = {
  DRAFT: 'grey',
  OPEN: 'lime',
  CANCELLED: 'red',
  COMPLETED: 'blue',
};

export default function Trips() {
  const { t } = useTranslation();
  const format = useFormat();
  const query = useQuery({ queryKey: ['admin', 'trips'], queryFn: api.admin.trips });
  const [editing, setEditing] = useState<AdminTrip | 'new' | null>(null);
  const [cancelling, setCancelling] = useState<AdminTrip | null>(null);
  return (
    <>
      <PageHead
        trail={[{ label: t('admin.trail'), href: '/admin' }]}
        title={t('trips.title')}
        subtitle={t('trips.subtitle')}
      >
        <Button onClick={() => setEditing('new')}>{t('trips.add')}</Button>
      </PageHead>
      <Card title={t('trips.list')}>
        <Loaded query={query}>
          {({ now, items }) =>
            items.length ? (
              <Table
                columns={[
                  t('trips.trip'),
                  t('trips.when'),
                  t('trips.price'),
                  t('trips.seats'),
                  t('trips.status'),
                  '',
                ]}
              >
                {items.map((trip) => {
                  const ahead =
                    trip.startsAt > now && (trip.status === 'OPEN' || trip.status === 'DRAFT');
                  return (
                    <tr key={trip.id}>
                      <td>
                        <b>{trip.title}</b>
                        <small>{trip.city}</small>
                      </td>
                      <td>{format.moment(trip.startsAt)}</td>
                      <td>{t('common.money', { amount: pounds(trip.pricePiastres) })}</td>
                      <td>{t('trips.taken', { taken: trip.taken, capacity: trip.capacity })}</td>
                      <td>
                        <Chip tone={tones[trip.status]}>{t(`tripStatus.${trip.status}`)}</Chip>
                      </td>
                      <td>
                        {ahead ? (
                          <div className="actions">
                            <Button
                              variant="outline"
                              aria-label={t('common.editOne', { name: trip.title })}
                              onClick={() => setEditing(trip)}
                            >
                              {t('common.edit')}
                            </Button>
                            <Button
                              variant="danger"
                              aria-label={t('trips.cancelOne', { name: trip.title })}
                              onClick={() => setCancelling(trip)}
                            >
                              {t('trips.cancel')}
                            </Button>
                          </div>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </Table>
            ) : (
              <Empty title={t('trips.none')} />
            )
          }
        </Loaded>
      </Card>
      {editing ? (
        <TripDialog trip={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />
      ) : null}
      {cancelling ? <CancelDialog trip={cancelling} onClose={() => setCancelling(null)} /> : null}
    </>
  );
}

function CancelDialog({ trip, onClose }: { trip: AdminTrip; onClose: () => void }) {
  const { t } = useTranslation();
  const cancel = useSave(() => api.admin.cancelTrip(trip.id), t('trips.cancelled'), onClose);
  return (
    <Dialog title={t('trips.cancelTitle', { name: trip.title })} onClose={onClose}>
      <p>{trip.taken ? t('trips.cancelText', { count: trip.taken }) : t('trips.cancelEmpty')}</p>
      <div className="form">
        <Failure error={cancel.error} />
        <div className="actions">
          <Button variant="danger" busy={cancel.isPending} onClick={() => cancel.mutate(undefined)}>
            {t('trips.cancelTrip')}
          </Button>
          <Button variant="outline" onClick={onClose}>
            {t('trips.keep')}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

interface Values {
  title: string;
  city: string;
  summary: string;
  startDay: string;
  startTime: string;
  endDay: string;
  endTime: string;
  meetingPoint: string;
  included: string;
  price: string;
  capacity: string;
  open: boolean;
}

function TripDialog({ trip, onClose }: { trip: AdminTrip | null; onClose: () => void }) {
  const { t } = useTranslation();
  const format = useFormat();
  const timeZone = useSession().data?.club.timezone;
  const day = (at: string) => todayIn(timeZone, new Date(at));
  const form = useForm<Values, unknown, SaveTripInput>({
    resolver: schemaResolver<Values, SaveTripInput>(
      saveTripSchema,
      ({ price, capacity, included, ...rest }) => ({
        ...rest,
        included: lines(included),
        pricePiastres: piastres(price),
        capacity: number(capacity),
      }),
      (path) =>
        path === 'pricePiastres' ? 'price' : path.startsWith('included') ? 'included' : path,
    ),
    defaultValues: {
      title: trip?.title ?? '',
      city: trip?.city ?? '',
      summary: trip?.summary ?? '',
      startDay: trip ? day(trip.startsAt) : '',
      startTime: trip ? format.time(trip.startsAt) : '',
      endDay: trip ? day(trip.endsAt) : '',
      endTime: trip ? format.time(trip.endsAt) : '',
      meetingPoint: trip?.meetingPoint ?? '',
      included: trip?.included.join('\n') ?? '',
      price: trip ? String(trip.pricePiastres / 100) : '',
      capacity: trip ? String(trip.capacity) : '',
      open: trip ? trip.status === 'OPEN' : true,
    },
  });
  const save = useSave(
    (input: SaveTripInput) => api.admin.saveTrip(trip?.id ?? null, input),
    t('trips.saved'),
    onClose,
  );
  const { register, formState } = form;
  const { errors } = formState;
  return (
    <FormDialog
      title={t(trip ? 'trips.edit' : 'trips.add')}
      error={save.error}
      busy={save.isPending}
      onSubmit={form.handleSubmit((input) => save.mutate(input))}
      onClose={onClose}
    >
      <div className="row">
        <TextField
          label={t('trips.name')}
          maxLength={100}
          error={errors.title?.message}
          {...register('title')}
        />
        <TextField
          label={t('trips.city')}
          maxLength={100}
          error={errors.city?.message}
          {...register('city')}
        />
      </div>
      <TextArea
        label={t('trips.summary')}
        maxLength={2000}
        error={errors.summary?.message}
        {...register('summary')}
      />
      <div className="row">
        <TextField
          type="date"
          label={t('trips.startDay')}
          error={errors.startDay?.message}
          {...register('startDay')}
        />
        <TextField
          type="time"
          label={t('trips.startTime')}
          error={errors.startTime?.message}
          {...register('startTime')}
        />
      </div>
      <div className="row">
        <TextField
          type="date"
          label={t('trips.endDay')}
          error={errors.endDay?.message}
          {...register('endDay')}
        />
        <TextField
          type="time"
          label={t('trips.endTime')}
          error={errors.endTime?.message}
          {...register('endTime')}
        />
      </div>
      <TextField
        label={t('trips.meetingPoint')}
        maxLength={100}
        error={errors.meetingPoint?.message}
        {...register('meetingPoint')}
      />
      <TextArea
        label={t('trips.included')}
        hint={t('plan.onePerLine')}
        error={errors.included?.message}
        {...register('included')}
      />
      <div className="row">
        <TextField
          label={t('trips.priceEgp')}
          type="number"
          min={1}
          step="0.01"
          error={errors.price?.message}
          {...register('price')}
        />
        <TextField
          label={t('trips.capacity')}
          type="number"
          min={1}
          max={500}
          error={errors.capacity?.message}
          {...register('capacity')}
        />
      </div>
      <Checkbox label={t('trips.open')} {...register('open')} />
      {trip?.taken ? <p className="alert info">{t('trips.tells', { count: trip.taken })}</p> : null}
    </FormDialog>
  );
}
