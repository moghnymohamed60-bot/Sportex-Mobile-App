import { useTranslation } from 'react-i18next';
import { SignedIn } from '../src/auth/SignedIn';

/** Doctors, admins and gate staff work in the web console. */
export default function WebConsole() {
  const { t } = useTranslation();
  return <SignedIn message={t('auth.useConsole')} />;
}
