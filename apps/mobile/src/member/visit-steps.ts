import type { Visitor } from '@sportex/shared';

export type StepState = 'done' | 'now' | 'later' | 'failed' | 'missed';
export const visitSteps = ['sent', 'membership', 'review', 'pass', 'gate'] as const;
export type VisitStep = (typeof visitSteps)[number];

/** How far an invitation has come. */
export function stepStates({
  status,
  answered,
  invitedBy,
}: Pick<Visitor, 'status' | 'answered' | 'invitedBy'>): Record<VisitStep, StepState> {
  const membership = invitedBy.memberUntil ? 'done' : 'failed';
  const start = { sent: 'done', membership } as const;
  if (status === 'COMPLETED') return { ...start, review: 'done', pass: 'done', gate: 'done' };
  if (status === 'APPROVED') return { ...start, review: 'done', pass: 'done', gate: 'now' };
  if (status === 'REJECTED') return { ...start, review: 'failed', pass: 'later', gate: 'later' };
  if (status === 'EXPIRED') {
    return answered
      ? { ...start, review: 'done', pass: 'done', gate: 'missed' }
      : { ...start, review: 'missed', pass: 'later', gate: 'later' };
  }
  return { ...start, review: 'now', pass: 'later', gate: 'later' };
}
