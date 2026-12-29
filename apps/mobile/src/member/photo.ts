import { ApiError, maxPhotoBytes, photoTypes, type PhotoType } from '@sportex/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { api } from '../auth/session';
import { queries } from '../lib/queries';

const allowed = (type: string | undefined): type is PhotoType =>
  photoTypes.includes(type as PhotoType);

/** Returns false when the person closes the picker without choosing. */
async function choosePhoto() {
  const picked = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: 'images',
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.8,
  });
  const asset = picked.assets?.[0];
  if (!asset) return false;
  const type = asset.mimeType;
  if (!allowed(type) || (asset.fileSize ?? 0) > maxPhotoBytes) {
    throw new ApiError('FILE_INVALID', 'Not an allowed photo.');
  }
  const { url, fields, key } = await api.member.photoUpload(type);
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) form.append(name, value);
  // Phones upload from a file address, browsers from the file itself.
  form.append('file', asset.file ?? ({ uri: asset.uri, name: 'photo', type } as unknown as Blob));
  const answer = await fetch(url, { method: 'POST', body: form }).catch(() => {
    throw new ApiError('OFFLINE', 'No connection.');
  });
  if (!answer.ok) throw new ApiError('FILE_INVALID', 'The upload was refused.');
  await api.member.setPhoto(key);
  return true;
}

export function usePhoto() {
  const client = useQueryClient();
  const onSuccess = () =>
    Promise.all(
      [queries.profile, queries.home].map(({ queryKey }) => client.invalidateQueries({ queryKey })),
    );
  return {
    choose: useMutation({ mutationFn: choosePhoto, onSuccess }),
    remove: useMutation({ mutationFn: api.member.removePhoto, onSuccess }),
  };
}
