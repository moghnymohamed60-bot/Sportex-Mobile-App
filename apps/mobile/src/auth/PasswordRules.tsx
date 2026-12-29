import { passwordRules } from '@sportex/shared';
import { Text, space } from '@sportex/ui';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

const names = Object.keys(passwordRules) as (keyof typeof passwordRules)[];

export function PasswordRules({ value }: { value: string }) {
  const { t } = useTranslation();
  const strong = names.every((name) => passwordRules[name](value));
  return (
    <View style={{ gap: space.md }}>
      <Text variant="chip" color={strong ? 'ink' : 'navy'}>
        {t(strong ? 'password.strong' : 'password.title')}
      </Text>
      <View role="list" style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: space.md }}>
        {names.map((name) => {
          const met = passwordRules[name](value);
          return (
            <Text
              key={name}
              variant="caption"
              color={met ? 'ink' : 'steel'}
              role="listitem"
              aria-label={t(met ? 'password.met' : 'password.notMet', {
                rule: t(`password.${name}`),
              })}
              style={{ width: '50%' }}
            >
              {`${met ? '✓' : '○'}  ${t(`password.${name}`)}`}
            </Text>
          );
        })}
      </View>
    </View>
  );
}
