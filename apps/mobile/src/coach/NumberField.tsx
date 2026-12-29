import { Text, colors, fonts, radius } from '@sportex/ui';
import type { ComponentProps } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

/** What a number field holds. An empty one counts as nothing entered. */
export const digits = (text: string) => text.replace(/\D/g, '');

interface NumberInputProps {
  /** Read out for the field. */
  label: string;
  value: string;
  onChange: (value: string) => void;
  maxLength?: number;
  large?: boolean;
  autoFocus?: boolean;
}

function NumberInput({
  label,
  value,
  onChange,
  maxLength = 3,
  large,
  autoFocus,
}: NumberInputProps) {
  return (
    <TextInput
      accessibilityLabel={label}
      value={value}
      onChangeText={(text) => onChange(digits(text))}
      inputMode="numeric"
      maxLength={maxLength}
      selectTextOnFocus
      autoFocus={autoFocus}
      placeholder="–"
      placeholderTextColor={colors.steel}
      style={[styles.input, large && { fontSize: 28 }]}
    />
  );
}

export function NumberField({
  caption,
  ...input
}: NumberInputProps & { /** Shown above the box. */ caption?: string }) {
  return (
    <View style={{ flex: 1, gap: 4 }}>
      {caption ? <Caption>{caption}</Caption> : null}
      <View style={[styles.box, input.large && { height: 64 }]}>
        <NumberInput {...input} />
      </View>
    </View>
  );
}

/** "2 / 4": the shots made and the attempts. */
export function ShotField(props: {
  caption: string;
  made: Pick<NumberInputProps, 'label' | 'value' | 'onChange'>;
  tried: Pick<NumberInputProps, 'label' | 'value' | 'onChange'>;
}) {
  return (
    <View style={{ flex: 1, gap: 4 }}>
      <Caption>{props.caption}</Caption>
      <View style={styles.box}>
        <NumberInput {...props.made} maxLength={2} />
        <Text variant="cardTitle" color="steel" importantForAccessibility="no">
          /
        </Text>
        <NumberInput {...props.tried} maxLength={2} />
      </View>
    </View>
  );
}

const Caption = ({ children }: ComponentProps<typeof Text>) => (
  <Text variant="caption" color="steel" style={{ fontSize: 14 }} numberOfLines={1}>
    {children}
  </Text>
);

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 52,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
  },
  input: {
    flex: 1,
    minWidth: 0,
    height: '100%',
    paddingHorizontal: 0,
    paddingVertical: 0,
    textAlign: 'center',
    fontFamily: fonts.semiBold,
    fontSize: 16,
    color: colors.navy,
  },
});
