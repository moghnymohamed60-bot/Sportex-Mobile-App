import { Button, Text } from '@sportex/ui';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { AccessCard } from '../src/auth/AccessCard';

export default function ResetRequested() {
  const { t } = useTranslation();
  return (
    <AccessCard title={t('reset.sentTitle')}>
      <Text variant="input">{t('reset.sentBody')}</Text>
      <Text color="steel">{t('reset.privacy')}</Text>
      <Button title={t('reset.backToLogin')} onPress={() => router.dismissTo('/login')} />
      <Button
        title={t('reset.tryAnother')}
        variant="secondary"
        onPress={() => router.dismissTo('/forgot-password')}
      />
      <Text color="steel">{t('reset.expiry')}</Text>
    </AccessCard>
  );
}
