import { BottomSheet, Button, SelectField, Text, TextField } from '@sportex/ui';
import { useRef, useState, type ComponentRef } from 'react';
import { useTranslation } from 'react-i18next';
import { View, type TextInput } from 'react-native';
import { longDate, pastDay } from '../lib/dates';

const parts = [
  { name: 'day', length: 2 },
  { name: 'month', length: 2 },
  { name: 'year', length: 4 },
] as const;

export interface BirthDateFieldProps {
  /** YYYY-MM-DD, or an empty string. */
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

/** Typing a birth date is quicker than scrolling a calendar back through many years. */
export function BirthDateField({ value, onChange, error }: BirthDateFieldProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({ day: '', month: '', year: '' });
  const [invalid, setInvalid] = useState(false);
  const inputs = useRef<(ComponentRef<typeof TextInput> | null)[]>([]);

  const show = () => {
    const [year = '', month = '', day = ''] = value ? value.split('-') : [];
    setDraft({ day, month, year });
    setInvalid(false);
    setOpen(true);
  };
  const done = () => {
    const picked = pastDay(draft.day, draft.month, draft.year);
    setInvalid(!picked);
    if (!picked) return;
    onChange(picked);
    setOpen(false);
  };

  return (
    <>
      <SelectField
        roomy
        label={t('fields.birthDate')}
        placeholder={t('signup.datePlaceholder')}
        value={value ? longDate(value) : undefined}
        icon="calendar"
        error={error}
        onPress={show}
      />
      <BottomSheet
        visible={open}
        onClose={() => setOpen(false)}
        closeLabel={t('common.close')}
        title={t('fields.birthDate')}
      >
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {parts.map(({ name, length }, index) => (
            <View key={name} style={{ flex: length }}>
              <TextField
                ref={(input) => {
                  inputs.current[index] = input;
                }}
                label={t(`signup.${name}`)}
                value={draft[name]}
                onChangeText={(text) => {
                  const digits = text.replace(/\D/g, '');
                  setDraft({ ...draft, [name]: digits });
                  setInvalid(false);
                  if (digits.length === length) inputs.current[index + 1]?.focus();
                }}
                invalid={invalid}
                inputMode="numeric"
                maxLength={length}
                autoFocus={index === 0}
                onSubmitEditing={done}
              />
            </View>
          ))}
        </View>
        {invalid ? (
          <Text variant="caption" color="red" accessibilityRole="alert">
            {t('signup.dateInvalid')}
          </Text>
        ) : null}
        <Button title={t('common.done')} onPress={done} />
      </BottomSheet>
    </>
  );
}
