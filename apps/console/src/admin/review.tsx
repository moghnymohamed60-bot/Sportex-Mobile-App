'use client';
import type { ReviewInput, ReviewQuery } from '@sportex/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Chip, Dialog, Failure, TextArea, type Tone } from '@/ui/kit';
import { useToast } from '@/ui/Toast';

type Status = ReviewQuery['status'] | 'COMPLETED' | 'EXPIRED';
const tones: Record<Status, Tone> = {
  PENDING: 'amber',
  APPROVED: 'lime',
  REJECTED: 'red',
  CANCELLED: 'grey',
  COMPLETED: 'blue',
  EXPIRED: 'grey',
};
export function StatusChip({ status }: { status: Status }) {
  const { t } = useTranslation();
  return <Chip tone={tones[status]}>{t(`status.${status}`)}</Chip>;
}

/** The answer of the club to one request. */
export function useReview(
  action: (id: string, input: ReviewInput) => Promise<unknown>,
  { approved, refused }: { approved: string; refused: string },
) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: ({ id, ...input }: ReviewInput & { id: string }) => action(id, input),
    onSuccess: (_, { approve }) => toast(approve ? approved : refused),
    // After a failure too, because somebody else may have answered first.
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['admin'] }),
  });
}

/** Approve at once, or refuse with a reason that the member reads. */
export function ReviewButtons({
  id,
  name,
  review,
}: {
  id: string;
  /** Tells two buttons apart when they are read out. */
  name: string;
  review: ReturnType<typeof useReview>;
}) {
  const { t } = useTranslation();
  const [refusing, setRefusing] = useState(false);
  const busy = review.isPending && review.variables.id === id;
  return (
    <div className="actions">
      <Button
        busy={busy}
        disabled={review.isPending && !busy}
        aria-label={t('review.approveOne', { name })}
        onClick={() => review.mutate({ id, approve: true })}
      >
        {t('review.approve')}
      </Button>
      <Button
        variant="danger"
        disabled={review.isPending}
        aria-label={t('review.refuseOne', { name })}
        onClick={() => {
          review.reset();
          setRefusing(true);
        }}
      >
        {t('review.refuse')}
      </Button>
      {refusing ? (
        <RefuseDialog
          name={name}
          busy={busy}
          error={review.error}
          onClose={() => setRefusing(false)}
          onRefuse={(note) =>
            review.mutate({ id, approve: false, note }, { onSuccess: () => setRefusing(false) })
          }
        />
      ) : null}
    </div>
  );
}

function RefuseDialog({
  name,
  busy,
  error,
  onClose,
  onRefuse,
}: {
  name: string;
  busy: boolean;
  error: unknown;
  onClose: () => void;
  onRefuse: (note: string) => void;
}) {
  const { t } = useTranslation();
  const [note, setNote] = useState('');
  const [missing, setMissing] = useState(false);
  return (
    <Dialog title={t('review.refuseOne', { name })} onClose={onClose}>
      <form
        className="form"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (note.trim()) onRefuse(note.trim());
          else setMissing(true);
        }}
      >
        <Failure error={error} />
        <TextArea
          label={t('review.reason')}
          hint={t('review.reasonHint')}
          error={missing && !note.trim() ? t('review.reasonMissing') : undefined}
          maxLength={500}
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
        <div className="actions">
          <Button type="submit" variant="danger" busy={busy}>
            {t('review.refuse')}
          </Button>
          <Button variant="outline" onClick={onClose}>
            {t('common.cancel')}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

/** Waiting, approved and refused requests of one kind. */
export const reviewViews = ['PENDING', 'APPROVED', 'REJECTED'] as const;
export const viewOf = (value: string | null) =>
  reviewViews.find((view) => view === value?.toUpperCase()) ?? 'PENDING';
