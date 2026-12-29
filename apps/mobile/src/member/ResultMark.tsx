import { Text, colors, radius } from '@sportex/ui';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

export const outcome = ({ scoreFor, scoreAgainst }: { scoreFor: number; scoreAgainst: number }) =>
  scoreFor > scoreAgainst ? 'won' : scoreFor < scoreAgainst ? 'lost' : 'drawn';

const looks = {
  won: { bg: colors.greenTint, text: 'green' },
  lost: { bg: colors.redTint, text: 'red' },
  drawn: { bg: colors.greyTint, text: 'navy' },
} as const;

/** The W, L or D beside a result. */
export function ResultMark({
  result,
  size = 32,
}: {
  result: { scoreFor: number; scoreAgainst: number };
  size?: number;
}) {
  const { t } = useTranslation();
  const how = outcome(result);
  return (
    <View
      accessible
      accessibilityLabel={t(`result.${how}`)}
      style={{
        width: size,
        height: size,
        borderRadius: radius.sm,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: looks[how].bg,
      }}
    >
      <Text variant={size > 24 ? 'row' : 'chip'} color={looks[how].text}>
        {t(`result.short.${how}`)}
      </Text>
    </View>
  );
}
