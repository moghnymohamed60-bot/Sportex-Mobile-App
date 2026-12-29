import { ApiError, type UploadTarget } from '@sportex/shared';

export interface PickedFile {
  uri: string;
  name: string;
  type: string;
  size?: number;
  /** Only in a browser. */
  file?: File;
}

/** Sends a file straight to the storage, with the permission that the API signed. */
export async function sendFile({ url, fields }: UploadTarget, picked: PickedFile) {
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) form.append(name, value);
  // Phones upload from a file address, browsers from the file itself.
  const { uri, name, type } = picked;
  form.append('file', picked.file ?? ({ uri, name, type } as unknown as Blob));
  const answer = await fetch(url, { method: 'POST', body: form }).catch(() => {
    throw new ApiError('OFFLINE', 'No connection.');
  });
  if (!answer.ok) throw new ApiError('FILE_INVALID', 'The upload was refused.');
}
