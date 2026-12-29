import { BottomSheet, Button, Text } from '@sportex/ui';
import { useTranslation } from 'react-i18next';
import { errorMessage } from '../lib/error-message';
import { usePhoto } from './photo';

export function PhotoSheet({
  visible,
  hasPhoto,
  onClose,
}: {
  visible: boolean;
  hasPhoto: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { choose, remove } = usePhoto();
  const error = choose.error ?? remove.error;
  const close = () => {
    choose.reset();
    remove.reset();
    onClose();
  };
  return (
    <BottomSheet
      visible={visible}
      onClose={close}
      closeLabel={t('common.close')}
      title={t('photo.title')}
    >
      <Text color="steel">{t('photo.text')}</Text>
      {error ? (
        <Text variant="caption" color="red" accessibilityRole="alert">
          {errorMessage(error, t)}
        </Text>
      ) : null}
      <Button
        title={t(hasPhoto ? 'photo.change' : 'photo.choose')}
        loading={choose.isPending}
        disabled={remove.isPending}
        onPress={() => {
          remove.reset();
          choose.mutate(undefined, { onSuccess: (done) => done && close() });
        }}
      />
      {hasPhoto ? (
        <Button
          title={t('photo.remove')}
          variant="destructive"
          loading={remove.isPending}
          disabled={choose.isPending}
          onPress={() => {
            choose.reset();
            remove.mutate(undefined, { onSuccess: close });
          }}
        />
      ) : null}
    </BottomSheet>
  );
}
