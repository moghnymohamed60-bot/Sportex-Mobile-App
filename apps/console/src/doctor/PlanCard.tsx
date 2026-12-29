'use client';
import type { MedicalCase, PlanDraft } from '@sportex/shared';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useFormat } from '@/lib/session';
import { Button, Card, Chip, Empty, Facts } from '@/ui/kit';
import { PlanForm } from './PlanForm';

/** The plan the player follows, and the form to write one. */
export function PlanCard({ data }: { data: MedicalCase }) {
  const { t } = useTranslation();
  const format = useFormat();
  const { plan, draft } = data;
  const closed = data.stage === 'CLOSED';
  const [editing, setEditing] = useState(!plan && !closed);

  if (editing && !closed) {
    return (
      <Card title={t('plan.title')} note={t('plan.note')}>
        {plan ? <p className="alert info">{t('plan.replaces')}</p> : null}
        <PlanForm data={data} onSent={() => setEditing(false)} />
      </Card>
    );
  }
  return (
    <Card
      title={t('plan.title')}
      note={
        plan ? t('plan.sent', { at: format.moment(plan.sentAt), name: plan.sentBy }) : undefined
      }
      aside={
        plan ? (
          <Chip tone={plan.readBy.length ? 'lime' : 'amber'}>
            {t(plan.readBy.length ? 'plan.confirmed' : 'plan.unread')}
          </Chip>
        ) : null
      }
    >
      {plan ? (
        <>
          {plan.readBy.map((reader) => (
            <p key={reader.name} className="small muted">
              {t('plan.readBy', { name: reader.name, at: format.moment(reader.at) })}
            </p>
          ))}
          <PlanView plan={plan} />
        </>
      ) : (
        <Empty title={t('plan.none')} />
      )}
      {closed ? null : (
        <Button variant="outline" onClick={() => setEditing(true)}>
          {t(draft ? 'plan.continue' : 'plan.change')}
        </Button>
      )}
    </Card>
  );
}

function PlanView({ plan }: { plan: PlanDraft }) {
  const { t } = useTranslation();
  const format = useFormat();
  const { roadmap, treatment, canDo, avoid, contactIf, checkUp } = plan.sections;
  const list = (items: string[]) =>
    items.length ? (
      <ul>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    ) : null;
  return (
    <Facts
      items={[
        [t('plan.heading'), plan.title],
        [t('plan.summary'), plan.summary],
        [t('plan.returnOn'), plan.returnOn && format.date(plan.returnOn)],
        [
          t('plan.roadmap'),
          list(
            roadmap.map((step) =>
              t(step.to ? 'plan.stepRange' : 'plan.stepFrom', {
                title: step.title,
                from: format.day(step.from),
                to: step.to && format.day(step.to),
              }),
            ),
          ),
        ],
        [
          t('plan.treatment'),
          list(
            treatment.map((task) =>
              [
                task.title,
                task.note,
                task.timesPerDay && t('plan.times', { count: task.timesPerDay }),
                task.unlocksOn && t('plan.unlocks', { day: format.day(task.unlocksOn) }),
              ]
                .filter(Boolean)
                .join(' • '),
            ),
          ),
        ],
        [t('plan.canDo'), list(canDo)],
        [t('plan.avoid'), list(avoid)],
        [
          t('plan.checkUp'),
          checkUp
            ? list([`${format.moment(checkUp.at)}, ${checkUp.place}`, checkUp.note ?? ''])
            : null,
        ],
        [t('plan.contactIf'), list(contactIf)],
      ]}
    />
  );
}
