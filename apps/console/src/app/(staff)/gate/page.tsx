'use client';
import { ageOn, denyVisitorSchema, type GateVisit } from '@sportex/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Entries, entriesKey } from '@/gate/Entries';
import { Scanner } from '@/gate/Scanner';
import { api } from '@/lib/client';
import { homeOf, useFormat, useSession } from '@/lib/session';
import {
  Button,
  Card,
  Chip,
  Dialog,
  Empty,
  Facts,
  Failure,
  PageHead,
  Select,
  TextField,
} from '@/ui/kit';

type Decision = 'admitted' | 'denied';

export default function Gate() {
  const { t } = useTranslation();
  const role = useSession().data?.role;
  const queryClient = useQueryClient();
  const [code, setCode] = useState('');
  const [missing, setMissing] = useState(false);
  const [decision, setDecision] = useState<Decision | null>(null);
  const [denying, setDenying] = useState(false);

  const check = useMutation({ mutationFn: (value: string) => api.gate.check(value) });
  const settle = () => queryClient.invalidateQueries({ queryKey: entriesKey });
  const enter = useMutation({
    mutationFn: (value: string) => api.gate.enter(value),
    onSuccess: () => {
      setDecision('admitted');
      void settle();
    },
  });

  const look = (value: string) => {
    setCode(value);
    setMissing(!value.trim());
    setDecision(null);
    enter.reset();
    if (value.trim()) check.mutate(value.trim());
  };
  const next = () => {
    setCode('');
    setDecision(null);
    enter.reset();
    check.reset();
  };
  const used = check.variables ?? '';

  return (
    <>
      <PageHead
        trail={role === 'ADMIN' ? [{ label: t('admin.trail'), href: homeOf(role) }] : []}
        title={t('gate.title')}
        subtitle={t('gate.subtitle')}
      />
      <div className="columns side-first gate">
        <Card title={t('gate.pass')} note={t('gate.passNote')}>
          <div className="stack">
            <Scanner onCode={look} />
            <form
              className="form"
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                look(code);
              }}
            >
              <TextField
                label={t('gate.code')}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                maxLength={100}
                placeholder="SPX-XXXX-XXXX-XXXX-XXXX"
                error={missing ? t('gate.codeMissing') : undefined}
                value={code}
                onChange={(event) => setCode(event.target.value)}
              />
              <Button type="submit" variant="outline" busy={check.isPending}>
                {t('gate.check')}
              </Button>
            </form>
          </div>
        </Card>
        <div aria-live="polite">
          {check.data ? (
            <Card
              title={t('gate.found')}
              aside={
                decision ? (
                  <Chip tone={decision === 'admitted' ? 'lime' : 'red'}>
                    {t(`gate.${decision}`)}
                  </Chip>
                ) : (
                  <Chip tone="blue">{t('gate.valid')}</Chip>
                )
              }
            >
              <Visit visit={check.data} />
              <Failure error={enter.error} />
              <div className="actions">
                {decision ? (
                  <Button onClick={next}>{t('gate.next')}</Button>
                ) : (
                  <>
                    <Button busy={enter.isPending} onClick={() => enter.mutate(used)}>
                      {t('gate.allow')}
                    </Button>
                    <Button
                      variant="danger"
                      disabled={enter.isPending}
                      onClick={() => setDenying(true)}
                    >
                      {t('gate.deny')}
                    </Button>
                  </>
                )}
              </div>
            </Card>
          ) : check.error ? (
            <Card title={t('gate.notValid')} aside={<Chip tone="red">{t('gate.noEntry')}</Chip>}>
              <Failure error={check.error} />
              <Button variant="outline" onClick={next}>
                {t('gate.next')}
              </Button>
            </Card>
          ) : (
            <Card title={t('gate.waiting')}>
              <Empty title={t('gate.nothing')} text={t('gate.nothingText')} />
            </Card>
          )}
        </div>
      </div>
      <Entries />
      {denying && check.data ? (
        <DenyDialog
          code={used}
          visit={check.data}
          onClose={() => setDenying(false)}
          onDenied={() => {
            setDenying(false);
            setDecision('denied');
            void settle();
          }}
        />
      ) : null}
    </>
  );
}

function Visit({ visit }: { visit: GateVisit }) {
  const { t } = useTranslation();
  const format = useFormat();
  return (
    <Facts
      items={[
        [t('gate.visitor'), visit.nameAr ? `${visit.name} (${visit.nameAr})` : visit.name],
        [
          t('gate.birthDate'),
          t('gate.born', {
            day: format.date(visit.birthDate),
            age: ageOn(visit.visitDate, visit.birthDate),
          }),
        ],
        [t('gate.host'), `${visit.invitedBy.fullName} • ${visit.invitedBy.memberNo}`],
        [t('gate.visitDate'), format.longDay(visit.visitDate)],
        [t('gate.reference'), visit.reference],
      ]}
    />
  );
}

const reasons = ['noId', 'wrongPerson', 'behaviour', 'other'] as const;

function DenyDialog({
  code,
  visit,
  onClose,
  onDenied,
}: {
  code: string;
  visit: GateVisit;
  onClose: () => void;
  onDenied: () => void;
}) {
  const { t } = useTranslation();
  const [choice, setChoice] = useState<(typeof reasons)[number]>('noId');
  const [text, setText] = useState('');
  const [missing, setMissing] = useState(false);
  const deny = useMutation({ mutationFn: api.gate.deny, onSuccess: onDenied });
  return (
    <Dialog title={t('gate.denyTitle', { name: visit.name })} onClose={onClose}>
      <form
        className="form"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          const reason = choice === 'other' ? text : t(`gate.reasons.${choice}`);
          const input = denyVisitorSchema.safeParse({ code, reason });
          setMissing(!input.success);
          if (input.success) deny.mutate(input.data);
        }}
      >
        <Select
          label={t('gate.reason')}
          value={choice}
          onChange={(event) => setChoice(event.target.value as typeof choice)}
        >
          {reasons.map((reason) => (
            <option key={reason} value={reason}>
              {t(`gate.reasons.${reason}`)}
            </option>
          ))}
        </Select>
        {choice === 'other' ? (
          <TextField
            label={t('gate.what')}
            maxLength={200}
            error={missing ? t('gate.whatMissing') : undefined}
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
        ) : null}
        <Failure error={deny.error} />
        <div className="actions">
          <Button type="submit" variant="danger" busy={deny.isPending}>
            {t('gate.deny')}
          </Button>
          <Button variant="outline" onClick={onClose}>
            {t('common.cancel')}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
