import { ApiError, maxPhotoBytes, photoTypes, type PhotoType } from '@sportex/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { api } from '../auth/session';
import { queries } from '../lib/queries';
import { sendFile } from '../lib/upload';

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
  const target = await api.member.photoUpload(type);
  await sendFile(target, { uri: asset.uri, name: 'photo', type, file: asset.file });
  await api.member.setPhoto(target.key);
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
