import { SuccessScreen } from '@sportex/ui';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

const toServices = () => router.dismissTo('/services');

export default function Sent() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  return (
    <SuccessScreen
      title={t('register.sentTitle')}
      subtitle={t('register.sentText')}
      done={{ label: t('common.done'), onPress: toServices }}
      primary={{
        label: t('register.viewStatus'),
        onPress: () => router.replace({ pathname: '/register/status/[id]', params: { id } }),
      }}
      secondary={{ as: 'button', label: t('register.toServices'), onPress: toServices }}
    />
  );
}
