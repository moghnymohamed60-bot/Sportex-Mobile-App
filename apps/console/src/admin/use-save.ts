import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/ui/Toast';

/** Saves something of the club and refreshes every admin page. */
export function useSave<Input, Result>(
  action: (input: Input) => Promise<Result>,
  done: string | ((result: Result) => string),
  onDone?: () => void,
) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: action,
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({ queryKey: ['admin'] });
      toast(typeof done === 'string' ? done : done(result));
      onDone?.();
    },
  });
}
