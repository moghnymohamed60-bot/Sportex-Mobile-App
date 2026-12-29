'use client';
import type { MedicalCase } from '@sportex/shared';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '@/lib/client';
import { useFormat } from '@/lib/session';
import { Button, Card, Dialog, Failure } from '@/ui/kit';
import { ClearanceChip } from './bits';
import { useCaseAction } from './use-case-action';

/** Only the doctor decides who may train. Clearing the player also closes the case. */
export function ClearanceCard({ data }: { data: MedicalCase }) {
  const { t } = useTranslation();
  const format = useFormat();
  const [asking, setAsking] = useState(false);
  const { status, at } = data.clearance;
  const clear = status === 'MEDICAL_HOLD';
  const next = clear ? 'clear' : 'hold';
  const save = useCaseAction(data.id, t(`clearance.${next}Done`), api.doctor.setClearance);
  return (
    <Card
      title={t('clearance.title')}
      note={at ? t('clearance.since', { at: format.moment(at) }) : undefined}
      aside={<ClearanceChip status={status} />}
    >
      <p className="muted">{t('clearance.note')}</p>
      <div className="actions">
        <Button variant={clear ? 'lime' : 'danger'} onClick={() => setAsking(true)}>
          {t(`clearance.${next}`)}
        </Button>
        {status === 'CLEARED' && data.stage !== 'CLOSED' ? (
          <Button variant="outline" busy={save.isPending} onClick={() => save.mutate('CLEARED')}>
            {t('clearance.close')}
          </Button>
        ) : null}
      </div>
      {asking ? (
        <Dialog
          title={t(`clearance.${next}Title`, { name: data.player.name })}
          onClose={() => setAsking(false)}
        >
          <p>{t(`clearance.${next}Text`)}</p>
          <div className="form">
            <Failure error={save.error} />
            <div className="actions">
              <Button
                variant={clear ? 'primary' : 'danger'}
                busy={save.isPending}
                onClick={() =>
                  save.mutate(clear ? 'CLEARED' : 'MEDICAL_HOLD', {
                    onSuccess: () => setAsking(false),
                  })
                }
              >
                {t(`clearance.${next}`)}
              </Button>
              <Button variant="outline" onClick={() => setAsking(false)}>
                {t('common.cancel')}
              </Button>
            </div>
          </div>
        </Dialog>
      ) : null}
    </Card>
  );
}
