import { printToFileAsync } from 'expo-print';
import { shareAsync } from 'expo-sharing';

/** Makes a PDF of the page and lets the person save or send it. */
export async function printPdf(html: string, _title: string): Promise<void> {
  const { uri } = await printToFileAsync({ html });
  await shareAsync(uri, { UTI: 'com.adobe.pdf', mimeType: 'application/pdf' });
}
