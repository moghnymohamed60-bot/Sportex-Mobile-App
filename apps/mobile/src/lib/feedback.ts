import { toast } from '@sportex/ui';
import { NotificationFeedbackType, notificationAsync } from 'expo-haptics';

/** After something the person confirmed has worked: a short buzz, and a toast when nothing else says it. */
export function confirmed(message?: string) {
  // Not every phone can vibrate.
  notificationAsync(NotificationFeedbackType.Success).catch(() => {});
  if (message) toast(message);
}
