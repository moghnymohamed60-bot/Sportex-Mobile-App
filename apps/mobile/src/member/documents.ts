import {
  ApiError,
  documentFileTypes,
  maxDocumentBytes,
  type DocumentFileType,
  type DocumentType,
} from '@sportex/shared';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { api } from '../auth/session';
import { sendFile, type PickedFile } from '../lib/upload';

type Allowed = PickedFile & { type: DocumentFileType };

export const isFileInvalid = (error: unknown) =>
  error instanceof ApiError && error.code === 'FILE_INVALID';

/** Null when the person closes the picker without choosing. */
export async function pickDocument(from: 'photos' | 'files'): Promise<Allowed | null> {
  const file = from === 'photos' ? await pickPhoto() : await pickFile();
  if (!file) return null;
  const type = documentFileTypes.find((one) => one === file.type);
  if (!type || (file.size ?? 0) > maxDocumentBytes) {
    throw new ApiError('FILE_INVALID', 'Not an allowed file.');
  }
  return { ...file, type };
}

async function pickPhoto(): Promise<PickedFile | null> {
  // A quality below 1 makes iPhones send a JPG and not their own format.
  const { assets } = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: 'images',
    quality: 0.8,
  });
  const asset = assets?.[0];
  return asset
    ? {
        uri: asset.uri,
        name: asset.fileName ?? 'photo.jpg',
        type: asset.mimeType ?? '',
        size: asset.fileSize,
        file: asset.file,
      }
    : null;
}

async function pickFile(): Promise<PickedFile | null> {
  const { assets } = await DocumentPicker.getDocumentAsync({
    type: [...documentFileTypes],
    base64: false,
  });
  const asset = assets?.[0];
  return asset
    ? {
        uri: asset.uri,
        name: asset.name,
        type: asset.mimeType ?? '',
        size: asset.size,
        // The type says expo-file-system's File. In a browser it is the browser's own.
        file: asset.file as PickedFile['file'],
      }
    : null;
}

export async function uploadDocument(type: DocumentType, file: Allowed) {
  const { id, target } = await api.membership.startUpload({
    type,
    fileName: file.name.slice(-150),
    contentType: file.type,
  });
  await sendFile(target, file);
  return api.membership.finishUpload(id);
}
