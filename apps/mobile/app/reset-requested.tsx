import { Button, Text } from '@sportex/ui';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { AccessCard } from '../src/auth/AccessCard';

export default function ResetRequested() {
  const { t } = useTranslation();
  return (
    <AccessCard title={t('reset.sentTitle')}>
      <Text style={{ fontSize: 16, lineHeight: 30 }}>{t('reset.sentBody')}</Text>
      <Text color="steel" style={{ lineHeight: 26 }}>
        {t('reset.privacy')}
      </Text>
      <Button
        title={t('reset.backToLogin')}
        size="card"
        onPress={() => router.dismissTo('/login')}
      />
      <Button
        title={t('reset.tryAnother')}
        size="card"
        variant="secondary"
        onPress={() => router.dismissTo('/forgot-password')}
      />
      <Text color="steel" style={{ lineHeight: 26 }}>
        {t('reset.expiry')}
      </Text>
    </AccessCard>
  );
}
