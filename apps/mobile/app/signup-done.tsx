import { SuccessScreen } from '@sportex/ui';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

/** Outside the sign-up stack, so that going back leads to login and not to a used code. */
export default function SignupDone() {
  const { t } = useTranslation();
  const toLogin = () => router.dismissTo('/login');
  return (
    <SuccessScreen
      title={t('signup.doneTitle')}
      subtitle={t('signup.doneBody')}
      done={{ label: t('common.done'), onPress: toLogin }}
      primary={{ label: t('signup.toLogin'), onPress: toLogin }}
    />
  );
}
