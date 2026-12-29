'use client';
import { planDraftSchema, planSchema, type MedicalCase, type PlanDraft } from '@sportex/shared';
import { useRef } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { api } from '@/lib/client';
import { schemaResolver } from '@/lib/form';
import { useSession } from '@/lib/session';
import { Icon } from '@/ui/Icon';
import { Button, Failure, Select, TextArea, TextField } from '@/ui/kit';
import { injuryName } from './bits';
import {
  newStep,
  newTask,
  nextStepStart,
  planField,
  planInput,
  planValues,
  type PlanValues,
} from './plan-form';
import { useCaseAction } from './use-case-action';

export function PlanForm({ data, onSent }: { data: MedicalCase; onSent: () => void }) {
  const { t } = useTranslation();
  const timeZone = useSession().data?.club.timezone ?? 'Africa/Cairo';
  /** A draft may still have gaps. What the player gets may not. */
  const sending = useRef(false);
  const injury = data.report && injuryName(data.report, t).toLowerCase();
  const form = useForm<PlanValues, unknown, PlanDraft>({
    resolver: schemaResolver<PlanValues, PlanDraft>(
      () => (sending.current ? planSchema : planDraftSchema),
      (values) => planInput(values, timeZone),
      planField,
    ),
    defaultValues: planValues(data.draft ?? data.plan, {
      today: data.today,
      timeZone,
      title: injury ? t('plan.defaultTitle', { injury }) : '',
    }),
  });
  const { register, control, formState, getValues } = form;
  const { errors } = formState;
  const roadmap = useFieldArray({ control, name: 'roadmap' });
  const treatment = useFieldArray({ control, name: 'treatment' });
  const save = useCaseAction(data.id, t('plan.draftSaved'), api.doctor.saveDraft);
  const send = useCaseAction(data.id, t('plan.sentDone'), api.doctor.sendPlan);
  const busy = save.isPending || send.isPending;

  const submit = (toPlayer: boolean) => {
    sending.current = toPlayer;
    save.reset();
    send.reset();
    void form.handleSubmit((input) =>
      toPlayer ? send.mutate(input, { onSuccess: onSent }) : save.mutate(input),
    )();
  };

  return (
    <form
      className="form"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        submit(false);
      }}
    >
      <TextField
        label={t('plan.heading')}
        maxLength={150}
        error={errors.title?.message}
        {...register('title')}
      />
      <TextArea
        label={t('plan.summary')}
        hint={t('plan.summaryHint')}
        maxLength={2000}
        error={errors.summary?.message}
        {...register('summary')}
      />
      <div className="row">
        <TextField
          type="date"
          label={t('plan.startsOn')}
          error={errors.startsOn?.message}
          {...register('startsOn')}
        />
        <TextField
          type="date"
          label={t('plan.returnOn')}
          error={errors.returnOn?.message}
          {...register('returnOn')}
        />
      </div>

      <fieldset className="box">
        <legend>{t('plan.roadmap')}</legend>
        <div className="lines">
          {roadmap.fields.map((field, index) => {
            const at = errors.roadmap?.[index];
            return (
              <div className="line" key={field.id}>
                <div className="row">
                  <TextField
                    label={t('plan.step', { number: index + 1 })}
                    placeholder={t('plan.stepPlaceholder')}
                    maxLength={200}
                    error={at?.title?.message}
                    {...register(`roadmap.${index}.title`)}
                  />
                  <TextField
                    type="date"
                    label={t('plan.from')}
                    error={at?.from?.message}
                    {...register(`roadmap.${index}.from`)}
                  />
                  <TextField
                    type="date"
                    label={t('plan.to')}
                    error={at?.to?.message}
                    {...register(`roadmap.${index}.to`)}
                  />
                </div>
                <Button
                  variant="quiet"
                  className="icon-only"
                  aria-label={t('plan.removeStep', { number: index + 1 })}
                  onClick={() => roadmap.remove(index)}
                >
                  <Icon name="trash" />
                </Button>
              </div>
            );
          })}
          <ListError message={errors.roadmap?.root?.message ?? errors.roadmap?.message} />
          {roadmap.fields.length < 6 ? (
            <div>
              <Button
                variant="outline"
                onClick={() => roadmap.append(newStep(nextStepStart(getValues('roadmap'))))}
              >
                <Icon name="plus" size={18} />
                {t('plan.addStep')}
              </Button>
            </div>
          ) : null}
        </div>
      </fieldset>

      <fieldset className="box">
        <legend>{t('plan.treatment')}</legend>
        <div className="lines">
          {treatment.fields.map((field, index) => {
            const at = errors.treatment?.[index];
            return (
              <div className="line" key={field.id}>
                <div className="row">
                  <TextField
                    label={t('plan.task', { number: index + 1 })}
                    placeholder={t('plan.taskPlaceholder')}
                    maxLength={200}
                    error={at?.title?.message}
                    {...register(`treatment.${index}.title`)}
                  />
                  <TextField
                    label={t('plan.taskNote')}
                    maxLength={200}
                    error={at?.note?.message}
                    {...register(`treatment.${index}.note`)}
                  />
                  <Select
                    label={t('plan.timesPerDay')}
                    error={at?.timesPerDay?.message}
                    {...register(`treatment.${index}.timesPerDay`)}
                  >
                    {Array.from({ length: 10 }, (_, times) => (
                      <option key={times} value={times + 1}>
                        {t('plan.times', { count: times + 1 })}
                      </option>
                    ))}
                  </Select>
                  <TextField
                    type="date"
                    label={t('plan.unlocksOn')}
                    error={at?.unlocksOn?.message}
                    {...register(`treatment.${index}.unlocksOn`)}
                  />
                </div>
                <Button
                  variant="quiet"
                  className="icon-only"
                  aria-label={t('plan.removeTask', { number: index + 1 })}
                  onClick={() => treatment.remove(index)}
                >
                  <Icon name="trash" />
                </Button>
              </div>
            );
          })}
          <ListError message={errors.treatment?.root?.message ?? errors.treatment?.message} />
          {treatment.fields.length < 15 ? (
            <div>
              <Button variant="outline" onClick={() => treatment.append(newTask())}>
                <Icon name="plus" size={18} />
                {t('plan.addTask')}
              </Button>
            </div>
          ) : null}
        </div>
      </fieldset>

      <div className="row">
        <TextArea
          label={t('plan.canDo')}
          hint={t('plan.onePerLine')}
          error={errors.canDo?.message}
          {...register('canDo')}
        />
        <TextArea
          label={t('plan.avoid')}
          hint={t('plan.onePerLine')}
          error={errors.avoid?.message}
          {...register('avoid')}
        />
      </div>

      <fieldset className="box">
        <legend>{t('plan.checkUp')}</legend>
        <div className="row">
          <TextField
            type="date"
            label={t('plan.day')}
            error={errors.checkUp?.day?.message}
            {...register('checkUp.day')}
          />
          <TextField type="time" label={t('plan.time')} {...register('checkUp.time')} />
          <TextField
            label={t('plan.place')}
            maxLength={200}
            error={errors.checkUp?.place?.message}
            {...register('checkUp.place')}
          />
          <TextField
            label={t('plan.checkUpNote')}
            maxLength={200}
            error={errors.checkUp?.note?.message}
            {...register('checkUp.note')}
          />
        </div>
      </fieldset>
      <TextArea
        label={t('plan.contactIf')}
        hint={t('plan.onePerLine')}
        error={errors.contactIf?.message}
        {...register('contactIf')}
      />

      <Failure error={save.error ?? send.error} />
      {data.diagnosis ? null : <p className="alert amber">{t('plan.diagnosisFirst')}</p>}
      <div className="actions">
        <Button variant="lime" busy={busy} disabled={!data.diagnosis} onClick={() => submit(true)}>
          {t('plan.send')}
        </Button>
        <Button type="submit" variant="outline" busy={busy}>
          {t('plan.saveDraft')}
        </Button>
        {data.plan ? (
          <Button variant="quiet" onClick={onSent}>
            {t('common.cancel')}
          </Button>
        ) : null}
      </div>
      <p className="small muted">{t('plan.privacy')}</p>
    </form>
  );
}

const ListError = ({ message }: { message?: string }) =>
  message ? (
    <p className="error" role="alert">
      {message}
    </p>
  ) : null;
