import { BottomSheet, Button, Text, TextField, space } from '@sportex/ui';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../auth/session';
import { errorMessage } from '../lib/error-message';
import { printPdf } from '../lib/print-pdf';
import { myDataHtml } from './my-data-html';

/** A PDF of the member's data. It asks for the password, because medical records are in it. */
export function MyData({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const [password, setPassword] = useState('');
  const [missing, setMissing] = useState(false);
  const copy = useMutation({
    mutationFn: async (value: string) =>
      printPdf(myDataHtml(await api.member.export(value), t), t('myData.title')),
    onSuccess: () => close(),
  });
  const close = () => {
    setPassword('');
    setMissing(false);
    copy.reset();
    onClose();
  };
  return (
    <BottomSheet
      visible={visible}
      title={t('myData.title')}
      closeLabel={t('common.close')}
      onClose={() => {
        if (!copy.isPending) close();
      }}
    >
      <Text color="steel">{t('myData.text')}</Text>
      <TextField
        label={t('deleteAccount.password')}
        placeholder={t('fields.password')}
        value={password}
        onChangeText={(value) => {
          setPassword(value);
          setMissing(false);
          if (copy.isError) copy.reset();
        }}
        error={
          missing
            ? t('fields.passwordRequired')
            : copy.error
              ? errorMessage(copy.error, t)
              : undefined
        }
        reveal={{ show: t('common.showPassword'), hide: t('common.hidePassword') }}
        autoCapitalize="none"
        autoComplete="current-password"
      />
      <Button
        title={t('myData.confirm')}
        loading={copy.isPending}
        style={{ marginTop: space.xs }}
        onPress={() => {
          setMissing(!password);
          if (password) copy.mutate(password);
        }}
      />
    </BottomSheet>
  );
}
