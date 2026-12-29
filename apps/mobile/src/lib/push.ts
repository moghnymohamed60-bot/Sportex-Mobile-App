import type { PushTokenInput } from '@sportex/shared';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

let token: string | null = null;

/** The link inside the app that a message carries. */
const linkOf = ({ notification }: Notifications.NotificationResponse) => {
  const link = notification.request.content.data?.deepLink;
  return typeof link === 'string' && link.startsWith('/') ? link : null;
};

export const push = {
  /** Asks for permission and gives this phone's address to the club. */
  async register(save: (input: PushTokenInput) => Promise<void>) {
    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    // Expo delivers messages only to apps with an EAS project.
    if (!projectId) return;
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldPlaySound: false,
        shouldSetBadge: false,
        shouldShowBanner: true,
        shouldShowList: true,
      }),
    });
    const platform = Platform.OS === 'ios' ? 'ios' : 'android';
    if (platform === 'android') {
      // Android shows the permission question only once there is a channel.
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Sportex',
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }
    if (!(await Notifications.requestPermissionsAsync()).granted) return;
    token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    await save({ token, platform });
  },

  /** Best effort, and quick when the phone is offline. */
  async unregister(remove: (token: string) => Promise<void>) {
    if (!token) return;
    const wait = new Promise((resolve) => setTimeout(resolve, 3000));
    await Promise.race([remove(token).catch(() => {}), wait]);
    token = null;
  },

  /** Calls `open` when the person taps a message, also the one that started the app. */
  onOpen(open: (link: string) => void) {
    const handle = (response: Notifications.NotificationResponse) => {
      const link = linkOf(response);
      Notifications.clearLastNotificationResponse();
      if (link) open(link);
    };
    const first = Notifications.getLastNotificationResponse();
    if (first) handle(first);
    const listener = Notifications.addNotificationResponseReceivedListener(handle);
    return () => listener.remove();
  },
};
