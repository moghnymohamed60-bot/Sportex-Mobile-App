import { ApiError } from '@sportex/shared';
import type { TFunction } from 'i18next';

/** The text for an error. Copy lives in the i18n file, so it can be translated. */
export function errorMessage(error: unknown, t: TFunction): string {
  const code = error instanceof ApiError ? error.code : 'INTERNAL';
  return t(`errors.${code}`, { defaultValue: t('errors.INTERNAL') });
}
