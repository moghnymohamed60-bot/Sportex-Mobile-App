'use client';
import { useTranslation } from 'react-i18next';
import { CaseTable } from '@/doctor/CaseTable';
import { firstName } from '@/lib/format';
import { useDesk } from '@/lib/live';
import { useFormat } from '@/lib/session';
import { Card, Empty, Loaded, PageHead, Stat } from '@/ui/kit';

export default function DoctorDesk() {
  const { t } = useTranslation();
  const format = useFormat();
  return (
    <Loaded query={useDesk()}>
      {({ now, doctor, counts, queue }) => (
        <>
          <PageHead
            trail={[]}
            here={t('desk.trail')}
            title={t(`greeting.${format.hour(now) < 12 ? 'morning' : 'day'}`, {
              name: t('desk.doctor', { name: firstName(doctor.fullName) }),
            })}
            subtitle={t('desk.subtitle', { day: format.longDay(now) })}
          />
          <div className="stats">
            <Stat
              label={t('desk.newReports')}
              value={counts.newReports}
              hint={t('desk.newReportsHint')}
              icon="alert"
              tone="red"
              href="/doctor/cases"
            />
            <Stat
              label={t('desk.openCases')}
              value={counts.openCases}
              hint={t('desk.openCasesHint')}
              icon="clipboard"
              href="/doctor/cases"
            />
            <Stat
              label={t('desk.onHold')}
              value={counts.onHold}
              hint={t('desk.onHoldHint')}
              icon="shield"
              tone="amber"
            />
            <Stat
              label={t('desk.questions')}
              value={counts.questions}
              hint={t('desk.questionsHint')}
              icon="chat"
              tone="lime"
            />
          </div>
          <Card title={t('desk.queue')} note={t('desk.queueNote')}>
            {queue.length ? (
              <CaseTable items={queue} />
            ) : (
              <Empty title={t('desk.nothing')} text={t('desk.nothingText')} />
            )}
          </Card>
        </>
      )}
    </Loaded>
  );
}
