import { Share } from 'react-native';

/** Opens the phone's share sheet. */
export async function sharePass(message: string): Promise<'shared' | 'copied'> {
  await Share.share({ message });
  return 'shared';
}
