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
        borderRadius: size > 24 ? radius.sm : 8,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: looks[how].bg,
      }}
    >
      <Text
        color={looks[how].text}
        style={{ fontFamily: 'Cairo_600SemiBold', fontSize: size > 24 ? 14 : 12 }}
      >
        {t(`result.short.${how}`)}
      </Text>
    </View>
  );
}
