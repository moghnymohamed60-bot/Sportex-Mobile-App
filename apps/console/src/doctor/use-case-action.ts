import type { MedicalCase } from '@sportex/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/ui/Toast';

/** Saves something in a case, shows the case as it is now and refreshes the lists. */
export function useCaseAction<Input>(
  id: string,
  done: string,
  action: (id: string, input: Input) => Promise<MedicalCase>,
) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: (input: Input) => action(id, input),
    onSuccess: (updated) => {
      queryClient.setQueryData(['doctor', 'case', id], updated);
      void queryClient.invalidateQueries({ queryKey: ['doctor', 'desk'] });
      void queryClient.invalidateQueries({ queryKey: ['doctor', 'closed'] });
      toast(done);
    },
  });
}
