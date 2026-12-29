import { printToFileAsync } from 'expo-print';
import { shareAsync } from 'expo-sharing';
import { Share } from 'react-native';
import { passHtml } from './pass-html';

/** Opens the phone's share sheet. */
export async function sharePass(message: string): Promise<'shared' | 'copied'> {
  await Share.share({ message });
  return 'shared';
}

/** Makes a PDF of the pass and lets the person save or send it. */
export async function savePassPdf(url: string): Promise<void> {
  const { uri } = await printToFileAsync({ html: await passHtml(url) });
  await shareAsync(uri, { UTI: 'com.adobe.pdf', mimeType: 'application/pdf' });
}
