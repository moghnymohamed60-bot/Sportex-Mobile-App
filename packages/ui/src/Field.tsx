import { useState, type ComponentProps, type ReactNode } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';
import { colors, fonts, radius, space, touchTarget } from './tokens';

function Field(props: { label: string; error?: string; rtl?: boolean; children: ReactNode }) {
  const { label, error, rtl, children } = props;
  return (
    <View style={styles.field}>
      <Text variant="label" style={rtl && styles.rtl}>
        {label}
      </Text>
      {children}
      {error ? (
        <Text variant="caption" color="red" accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

export interface TextFieldProps extends Omit<ComponentProps<typeof TextInput>, 'style'> {
  label: string;
  error?: string;
  /** Red border without a message, for when one message covers several fields. */
  invalid?: boolean;
  /** For Arabic text, also while the app is in English. */
  rtl?: boolean;
  /** Adds the show and hide button for a password. */
  reveal?: { show: string; hide: string };
  icon?: IconName;
}

export function TextField(props: TextFieldProps) {
  const { label, error, invalid, rtl, reveal, icon, ref, ...input } = props;
  const [hidden, setHidden] = useState(true);
  return (
    <Field label={label} error={error} rtl={rtl}>
      <View style={[styles.box, styles.single, (error || invalid) && styles.invalid]}>
        {icon ? (
          <View style={{ paddingStart: space.lg }}>
            <Icon name={icon} />
          </View>
        ) : null}
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          accessibilityHint={error}
          placeholderTextColor={colors.steel}
          {...input}
          secureTextEntry={reveal ? hidden : input.secureTextEntry}
          style={[styles.input, icon && { paddingStart: 0 }, rtl && styles.rtl]}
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

export interface TextAreaProps extends Omit<ComponentProps<typeof TextInput>, 'style'> {
  label: string;
  /** Only read out, when a heading above already says it. */
  hideLabel?: boolean;
}

/** Several lines of text. It grows with them. */
export function TextArea({ label, hideLabel, ...input }: TextAreaProps) {
  const box = (
    <TextInput
      accessibilityLabel={label}
      placeholderTextColor={colors.steel}
      multiline
      textAlignVertical="top"
      {...input}
      style={[styles.box, styles.area]}
    />
  );
  return hideLabel ? box : <Field label={label}>{box}</Field>;
}

export interface SelectFieldProps {
  label: string;
  value?: string;
  placeholder?: string;
  icon?: IconName;
  error?: string;
  invalid?: boolean;
  onPress: () => void;
}

/** Looks like an input and opens a picker or a sheet. */
export function SelectField(props: SelectFieldProps) {
  const { label, value, placeholder, icon, error, invalid, onPress } = props;
  return (
    <Field label={label} error={error}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[label, value ?? placeholder].filter(Boolean).join(', ')}
        accessibilityHint={error}
        onPress={onPress}
        style={[styles.box, styles.single, styles.select, error || invalid ? styles.invalid : null]}
      >
        <Text variant="input" color={value ? 'navy' : 'steel'} style={{ flex: 1 }}>
          {value ?? placeholder}
        </Text>
        {icon ? <Icon name={icon} /> : null}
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
    <View style={[styles.box, styles.single, styles.search]}>
      <Icon name="search" />
      <TextInput
        accessibilityLabel={placeholder}
        placeholder={placeholder}
        placeholderTextColor={colors.steel}
        value={value}
        onChangeText={onChangeText}
        autoCorrect={false}
        returnKeyType="search"
        style={[styles.input, { paddingStart: 0 }]}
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
      aria-checked={selected}
      onPress={onPress}
      style={[styles.radio, selected && styles.radioOn]}
    >
      <View style={[styles.dot, selected && { backgroundColor: colors.navy }]} />
      <Text variant="label">{label}</Text>
    </Pressable>
  );
}

export interface CheckboxProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/** A sentence that the person agrees with. */
export function Checkbox({ label, checked, onChange }: CheckboxProps) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      aria-checked={checked}
      onPress={() => onChange(!checked)}
      style={styles.checkRow}
    >
      <CheckMark checked={checked} />
      <Text variant="caption" style={{ flex: 1 }}>
        {label}
      </Text>
    </Pressable>
  );
}

/** Only the square, for rows that are a checkbox as a whole. */
export function CheckMark({ checked }: { checked: boolean }) {
  return (
    <View style={[styles.check, checked && styles.checkOn]}>
      {checked ? <Icon name="check" color={colors.white} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: touchTarget },
  check: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.steel,
    backgroundColor: colors.white,
  },
  checkOn: { borderColor: colors.blue, backgroundColor: colors.blue },
  field: { gap: space.sm, alignSelf: 'stretch' },
  error: { fontFamily: fonts.medium },
  rtl: { writingDirection: 'rtl', textAlign: 'right' },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.white,
  },
  single: { height: 48 },
  select: { paddingHorizontal: space.lg },
  search: { paddingStart: space.lg },
  invalid: { borderWidth: 2, borderColor: colors.red },
  input: {
    flex: 1,
    height: '100%',
    minWidth: 0,
    paddingVertical: 0,
    paddingHorizontal: space.lg,
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.navy,
    textAlign: 'auto',
  },
  area: {
    alignSelf: 'stretch',
    minHeight: 96,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    fontFamily: fonts.regular,
    fontSize: 16,
    lineHeight: 26,
    color: colors.navy,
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
    gap: space.sm,
    minHeight: 48,
    paddingHorizontal: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  radioOn: { backgroundColor: colors.tint, borderColor: colors.blue },
  dot: { width: 10, height: 10, borderRadius: 5, borderWidth: 1, borderColor: colors.navy },
});
