import { Directory, File, Paths } from 'expo-file-system';
import { printToFileAsync } from 'expo-print';
import { shareAsync } from 'expo-sharing';

/** These files hold personal and medical details, so they stay in one folder that can be emptied. */
const folder = new Directory(Paths.cache, 'pdf');

/** Makes a PDF of the page and lets the person save or send it under the name `title`. */
export async function printPdf(html: string, title: string): Promise<void> {
  const file = new File((await printToFileAsync({ html })).uri);
  // The last one is not needed any more. This one stays, because the other app may still read it.
  removePdfs();
  folder.create({ intermediates: true });
  await file.move(new File(folder, `${title.replace(/[\\/:*?"<>|]/g, ' ')}.pdf`));
  await shareAsync(file.uri, { UTI: 'com.adobe.pdf', mimeType: 'application/pdf' });
}

export function removePdfs(): void {
  if (folder.exists) folder.delete();
}
