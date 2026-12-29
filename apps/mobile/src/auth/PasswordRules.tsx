import { passwordRules } from '@sportex/shared';
import { Text, fonts } from '@sportex/ui';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

const names = Object.keys(passwordRules) as (keyof typeof passwordRules)[];

export function PasswordRules({ value }: { value: string }) {
  const { t } = useTranslation();
  return (
    <View style={{ gap: 10 }}>
      <Text variant="caption" style={{ fontFamily: fonts.semiBold }}>
        {t('password.title')}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 10 }}>
        {names.map((name) => {
          const met = passwordRules[name](value);
          return (
            <Text
              key={name}
              variant="caption"
              color={met ? 'limeDark' : 'steel'}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: met }}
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
