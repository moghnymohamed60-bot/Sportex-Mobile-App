import { Text, colors, space, radius } from '@sportex/ui';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

const methods = ['CARD', 'WALLET'] as const;
export type PayMethod = (typeof methods)[number];

export function MethodPicker(props: { method: PayMethod; onChange: (method: PayMethod) => void }) {
  const { method, onChange } = props;
  const { t } = useTranslation();
  return (
    <View accessibilityRole="radiogroup" style={styles.methods}>
      {methods.map((one) => (
        <Pressable
          key={one}
          accessibilityRole="radio"
          accessibilityLabel={t(`checkout.${one}`)}
          aria-checked={method === one}
          onPress={() => onChange(one)}
          style={[styles.method, method === one && styles.methodOn]}
        >
          <View style={[styles.radio, method === one && { borderWidth: 5 }]} />
          <Text variant="label">{t(`checkout.${one}`)}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  methods: { flexDirection: 'row', gap: space.md },
  method: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: 48,
    paddingHorizontal: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  methodOn: { borderColor: colors.blue, backgroundColor: colors.tint },
  radio: {
    width: 16,
    height: 16,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.navy,
    backgroundColor: colors.white,
  },
});
