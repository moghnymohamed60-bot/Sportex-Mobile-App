import { MessageState, type IconName } from '@sportex/ui';
import { useTranslation } from 'react-i18next';
import { Screen } from './Screen';

type Feature = 'register' | 'visitors' | 'membership' | 'family' | 'trips' | 'recovery';

/** Holds the place of a feature that a later phase builds. */
export function NotReady({ feature, icon }: { feature: Feature; icon: IconName }) {
  const { t } = useTranslation();
  return (
    <Screen title={t(`notReady.${feature}`)}>
      <MessageState icon={icon} title={t('notReady.title')} message={t('notReady.message')} />
    </Screen>
  );
}
