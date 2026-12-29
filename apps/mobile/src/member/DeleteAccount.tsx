import { ConfirmSheet, TextField } from '@sportex/ui';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api, useSession } from '../auth/session';
import { errorMessage } from '../lib/error-message';

export function DeleteAccount({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const signOut = useSession((state) => state.signOut);
  const [password, setPassword] = useState('');
  const [missing, setMissing] = useState(false);
  const remove = useMutation({ mutationFn: api.member.deleteAccount, onSuccess: signOut });
  const keep = () => {
    if (remove.isPending) return;
    setPassword('');
    setMissing(false);
    remove.reset();
    onClose();
  };
  return (
    <ConfirmSheet
      visible={visible}
      title={t('deleteAccount.title')}
      message={t('deleteAccount.text')}
      closeLabel={t('common.close')}
      keepLabel={t('deleteAccount.keep')}
      confirmLabel={t('deleteAccount.confirm')}
      loading={remove.isPending}
      onKeep={keep}
      onConfirm={() => {
        setMissing(!password);
        if (password) remove.mutate(password);
      }}
    >
      <TextField
        label={t('deleteAccount.password')}
        placeholder={t('fields.password')}
        value={password}
        onChangeText={(value) => {
          setPassword(value);
          setMissing(false);
          if (remove.isError) remove.reset();
        }}
        error={
          missing
            ? t('fields.passwordRequired')
            : remove.error
              ? errorMessage(remove.error, t)
              : undefined
        }
        reveal={{ show: t('common.showPassword'), hide: t('common.hidePassword') }}
        autoCapitalize="none"
        autoComplete="current-password"
      />
    </ConfirmSheet>
  );
}
