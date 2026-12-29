import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';
import { colors, fonts, radius, touchTarget } from './tokens';

function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <View style={styles.field}>
      <Text variant="label">{label}</Text>
      {children}
      {error ? (
        <Text variant="caption" color="red" accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

export interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  label: string;
  error?: string;
  /** Adds the show and hide button for a password. */
  reveal?: { show: string; hide: string };
}

export function TextField({ label, error, reveal, ...input }: TextFieldProps) {
  const [hidden, setHidden] = useState(true);
  return (
    <Field label={label} error={error}>
      <View style={[styles.box, styles.soft, error ? styles.invalid : null]}>
        <TextInput
          accessibilityLabel={label}
          accessibilityHint={error}
          placeholderTextColor={colors.steel}
          {...input}
          secureTextEntry={reveal ? hidden : input.secureTextEntry}
          style={styles.input}
        />
        {reveal ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? reveal.show : reveal.hide}
            onPress={() => setHidden(!hidden)}
            style={styles.eye}
          >
            <Icon name="eye" color={hidden ? colors.steel : colors.ink} />
          </Pressable>
        ) : null}
      </View>
    </Field>
  );
}

export interface SelectFieldProps {
  label: string;
  value?: string;
  placeholder?: string;
  icon?: IconName;
  error?: string;
  onPress: () => void;
}

/** Looks like an input and opens a picker or a sheet. */
export function SelectField({ label, value, placeholder, icon, error, onPress }: SelectFieldProps) {
  return (
    <Field label={label} error={error}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[label, value ?? placeholder].filter(Boolean).join(', ')}
        accessibilityHint={error}
        onPress={onPress}
        style={[styles.box, styles.select, error ? styles.invalid : null]}
      >
        {icon ? <Icon name={icon} size={18} /> : null}
        <Text variant="input" color={value ? 'navy' : 'steel'} style={{ flex: 1 }}>
          {value ?? placeholder}
        </Text>
      </Pressable>
    </Field>
  );
}

export interface SearchFieldProps {
  placeholder: string;
  value: string;
  onChangeText: (value: string) => void;
}

export function SearchField({ placeholder, value, onChangeText }: SearchFieldProps) {
  return (
    <View style={[styles.box, styles.search]}>
      <Icon name="search" />
      <TextInput
        accessibilityLabel={placeholder}
        placeholder={placeholder}
        placeholderTextColor={colors.steel}
        value={value}
        onChangeText={onChangeText}
        autoCorrect={false}
        returnKeyType="search"
        style={[styles.input, { fontSize: 15, paddingStart: 0 }]}
      />
    </View>
  );
}

export interface RadioOptionProps {
  label: string;
  selected: boolean;
  onPress: () => void;
}

export function RadioOption({ label, selected, onPress }: RadioOptionProps) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={[styles.radio, selected && styles.radioOn]}
    >
      <View style={[styles.dot, selected && { backgroundColor: colors.navy }]} />
      <Text variant="caption" style={{ fontFamily: fonts.semiBold }}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6, alignSelf: 'stretch' },
  error: { fontFamily: fonts.semiBold },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.white,
  },
  soft: { height: 50, backgroundColor: colors.field },
  select: { height: 52, paddingHorizontal: 16 },
  search: { height: 48, paddingStart: 16 },
  invalid: { borderWidth: 2, borderColor: colors.red },
  input: {
    flex: 1,
    height: '100%',
    minWidth: 0,
    paddingVertical: 0,
    paddingHorizontal: 16,
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.navy,
    textAlign: 'auto',
  },
  eye: {
    width: touchTarget,
    height: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radio: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 47,
    paddingHorizontal: 12,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  radioOn: { backgroundColor: colors.tint, borderColor: colors.blue },
  dot: { width: 10, height: 10, borderRadius: 5, borderWidth: 1, borderColor: colors.navy },
});
