import { MessageState, type IconName } from '@sportex/ui';
import { useTranslation } from 'react-i18next';
import { Screen } from './Screen';

type Feature =
  'book' | 'register' | 'visitors' | 'membership' | 'family' | 'trips' | 'recovery' | 'payments';

/** Holds the place of a feature that a later phase builds. */
export function NotReady({
  feature,
  icon,
  kind,
}: {
  feature: Feature;
  icon: IconName;
  kind?: 'tab';
}) {
  const { t } = useTranslation();
  return (
    <Screen title={t(`notReady.${feature}`)} kind={kind}>
      <MessageState icon={icon} title={t('notReady.title')} message={t('notReady.message')} />
    </Screen>
  );
}
