import { passHtml } from './pass-html';

/** Browsers on computers often have no share sheet, so the text is copied there. */
export async function sharePass(message: string): Promise<'shared' | 'copied'> {
  if (navigator.share) {
    // Closing the share sheet is not a failure.
    await navigator.share({ text: message }).catch((error: Error) => {
      if (error.name !== 'AbortError') throw error;
    });
    return 'shared';
  }
  await navigator.clipboard.writeText(message);
  return 'copied';
}

/** Opens the print window of the browser, which can save as PDF. */
export async function savePassPdf(url: string): Promise<void> {
  const html = await passHtml(url);
  const frame = document.createElement('iframe');
  frame.title = 'Visitor pass';
  frame.style.cssText = 'position:fixed;width:0;height:0;border:0';
  const loaded = new Promise((resolve) => {
    frame.onload = resolve;
  });
  frame.srcdoc = html;
  document.body.append(frame);
  await loaded;
  frame.contentWindow?.addEventListener('afterprint', () => frame.remove());
  frame.contentWindow?.print();
}
