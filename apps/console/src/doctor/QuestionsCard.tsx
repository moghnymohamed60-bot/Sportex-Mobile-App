'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import { answerSchema, type CaseQuestion } from '@sportex/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { api } from '@/lib/client';
import { useFormat } from '@/lib/session';
import { Button, Card, Failure, TextArea } from '@/ui/kit';
import { useToast } from '@/ui/Toast';

export function QuestionsCard({ items }: { items: CaseQuestion[] }) {
  const { t } = useTranslation();
  const format = useFormat();
  if (!items.length) return null;
  return (
    <Card title={t('questions.title')} note={t('questions.note')}>
      <ul className="items">
        {items.map((item) => (
          <li key={item.id}>
            <p className="small muted">
              {item.askedBy} • {format.moment(item.askedAt)}
            </p>
            <p className="strong pre">{item.question}</p>
            {item.answer ? (
              <div className="box">
                <p className="small muted">
                  {item.answeredBy}
                  {item.answeredAt ? ` • ${format.moment(item.answeredAt)}` : null}
                </p>
                <p className="pre">{item.answer}</p>
              </div>
            ) : (
              <AnswerForm question={item} />
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}

function AnswerForm({ question }: { question: CaseQuestion }) {
  const { t } = useTranslation();
  const toast = useToast();
  const queryClient = useQueryClient();
  const form = useForm({ resolver: zodResolver(answerSchema), defaultValues: { answer: '' } });
  const send = useMutation({
    mutationFn: ({ answer }: { answer: string }) => api.doctor.answer(question.id, answer),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['doctor'] });
      toast(t('questions.sent', { name: question.askedBy }));
    },
  });
  return (
    <form className="form" noValidate onSubmit={form.handleSubmit((input) => send.mutate(input))}>
      <Failure error={send.error} />
      <TextArea
        label={t('questions.answer')}
        maxLength={2000}
        error={form.formState.errors.answer?.message}
        {...form.register('answer')}
      />
      <div className="actions">
        <Button type="submit" busy={send.isPending}>
          {t('questions.send')}
        </Button>
      </div>
    </form>
  );
}
