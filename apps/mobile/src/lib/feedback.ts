import { toast } from '@sportex/ui';
import { NotificationFeedbackType, notificationAsync } from 'expo-haptics';
import { useEffect } from 'react';

/** After something the person confirmed has worked: a short buzz, and a toast when nothing else says it. */
export function confirmed(message?: string) {
  // Not every phone can vibrate.
  notificationAsync(NotificationFeedbackType.Success).catch(() => {});
  if (message) toast(message);
}

/** The buzz of a screen that opens once the payment has gone through. */
export function useConfirmed(paid: boolean) {
  useEffect(() => {
    if (paid) confirmed();
  }, [paid]);
}
