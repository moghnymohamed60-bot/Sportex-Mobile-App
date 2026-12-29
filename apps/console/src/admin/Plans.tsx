'use client';
import { savePlanSchema, type AdminPlan, type SavePlanInput } from '@sportex/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { api } from '@/lib/client';
import { number, piastres, schemaResolver } from '@/lib/form';
import { pounds } from '@/lib/format';
import { Button, Card, Checkbox, Chip, Empty, Loaded, Select, Table, TextField } from '@/ui/kit';
import { FormDialog } from './FormDialog';
import { useSave } from './use-save';

/** What a membership costs and how long it lasts. */
export function Plans() {
  const { t } = useTranslation();
  const query = useQuery({ queryKey: ['admin', 'plans'], queryFn: api.admin.plans });
  const [editing, setEditing] = useState<AdminPlan | 'new' | null>(null);
  return (
    <Card
      title={t('plans.title')}
      note={t('plans.note')}
      aside={<Button onClick={() => setEditing('new')}>{t('plans.add')}</Button>}
    >
      <Loaded query={query}>
        {({ items }) =>
          items.length ? (
            <Table
              columns={[
                t('plans.name'),
                t('plans.type'),
                t('plans.length'),
                t('plans.price'),
                t('plans.status'),
                '',
              ]}
            >
              {items.map((plan) => (
                <tr key={plan.id}>
                  <td>
                    <b>{plan.name}</b>
                  </td>
                  <td>{t(`memberTypes.${plan.memberType}`)}</td>
                  <td>{t('plans.months', { count: plan.months })}</td>
                  <td>{t('common.money', { amount: pounds(plan.pricePiastres) })}</td>
                  <td>
                    <Chip tone={plan.isActive ? 'lime' : 'grey'}>
                      {t(plan.isActive ? 'plans.onSale' : 'plans.offSale')}
                    </Chip>
                  </td>
                  <td>
                    <div className="actions">
                      <Button
                        variant="outline"
                        aria-label={t('common.editOne', { name: plan.name })}
                        onClick={() => setEditing(plan)}
                      >
                        {t('common.edit')}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </Table>
          ) : (
            <Empty title={t('plans.none')} />
          )
        }
      </Loaded>
      {editing ? (
        <PlanDialog plan={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />
      ) : null}
    </Card>
  );
}

interface Values {
  name: string;
  memberType: string;
  months: string;
  price: string;
  isActive: boolean;
}
function PlanDialog({ plan, onClose }: { plan: AdminPlan | null; onClose: () => void }) {
  const { t } = useTranslation();
  const form = useForm<Values, unknown, SavePlanInput>({
    resolver: schemaResolver<Values, SavePlanInput>(
      savePlanSchema,
      ({ price, months, ...rest }) => ({
        ...rest,
        months: number(months),
        pricePiastres: piastres(price),
      }),
      (path) => (path === 'pricePiastres' ? 'price' : path),
    ),
    defaultValues: {
      name: plan?.name ?? '',
      memberType: plan?.memberType ?? 'MAIN',
      months: String(plan?.months ?? 12),
      price: plan ? String(plan.pricePiastres / 100) : '',
      isActive: plan?.isActive ?? true,
    },
  });
  const save = useSave(
    (input: SavePlanInput) => api.admin.savePlan(plan?.id ?? null, input),
    t('plans.saved'),
    onClose,
  );
  const { errors } = form.formState;
  return (
    <FormDialog
      title={t(plan ? 'plans.edit' : 'plans.add')}
      error={save.error}
      busy={save.isPending}
      onSubmit={form.handleSubmit((input) => save.mutate(input))}
      onClose={onClose}
    >
      <TextField
        label={t('plans.name')}
        maxLength={100}
        error={errors.name?.message}
        {...form.register('name')}
      />
      <div className="row">
        <Select label={t('plans.type')} {...form.register('memberType')}>
          <option value="MAIN">{t('memberTypes.MAIN')}</option>
          <option value="AFFILIATE">{t('memberTypes.AFFILIATE')}</option>
        </Select>
        <TextField
          label={t('plans.lengthMonths')}
          type="number"
          min={1}
          max={60}
          error={errors.months?.message}
          {...form.register('months')}
        />
      </div>
      <TextField
        label={t('plans.priceEgp')}
        type="number"
        min={1}
        step="0.01"
        hint={t('plans.priceHint')}
        error={errors.price?.message}
        {...form.register('price')}
      />
      <Checkbox label={t('plans.sell')} {...form.register('isActive')} />
    </FormDialog>
  );
}
