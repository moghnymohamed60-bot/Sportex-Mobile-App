import { router, type Href } from 'expo-router';
import { useEffect } from 'react';
import { api } from '../auth/session';
import { push } from '../lib/push';
import { queryClient } from '../lib/query-client';

export function PushRegistration() {
  useEffect(() => {
    // Without it the messages still arrive in the app's own list.
    push.register(api.pushTokens.add).catch(() => {});
    return push.onOpen((link) => {
      void queryClient.invalidateQueries();
      router.push(link as Href);
    });
  }, []);
  return null;
}
