'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import { saveDiagnosisSchema, severities, type MedicalCase } from '@sportex/shared';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { api } from '@/lib/client';
import { Button, Card, Failure, Select, TextField } from '@/ui/kit';
import { useCaseAction } from './use-case-action';

const severityOf = (value: string | null) =>
  severities.find((severity) => severity === value) ?? severities[0];

export function DiagnosisCard({ data }: { data: MedicalCase }) {
  const { t } = useTranslation();
  const form = useForm({
    resolver: zodResolver(saveDiagnosisSchema),
    values: { diagnosis: data.diagnosis ?? '', severity: severityOf(data.severity) },
    resetOptions: { keepDirtyValues: true },
  });
  const save = useCaseAction(data.id, t('case.diagnosisSaved'), api.doctor.diagnose);
  const { errors, isDirty } = form.formState;
  return (
    <Card title={t('case.diagnosis')} note={t('case.diagnosisNote')}>
      <form
        className="form"
        noValidate
        onSubmit={form.handleSubmit((input) =>
          save.mutate(input, { onSuccess: () => form.reset(input) }),
        )}
      >
        <Failure error={save.error} />
        <div className="row">
          <TextField
            label={t('case.diagnosis')}
            maxLength={150}
            placeholder={t('case.diagnosisPlaceholder')}
            error={errors.diagnosis?.message}
            {...form.register('diagnosis')}
          />
          <Select label={t('case.severity')} {...form.register('severity')}>
            {severities.map((severity) => (
              <option key={severity} value={severity}>
                {t(`severity.${severity}`)}
              </option>
            ))}
          </Select>
        </div>
        <div className="actions">
          <Button type="submit" busy={save.isPending} disabled={!isDirty && !!data.diagnosis}>
            {t('case.saveDiagnosis')}
          </Button>
        </div>
      </form>
    </Card>
  );
}
