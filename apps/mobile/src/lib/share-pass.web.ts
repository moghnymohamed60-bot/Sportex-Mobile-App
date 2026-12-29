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
