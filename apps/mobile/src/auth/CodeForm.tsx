import { signupCodeSchema } from '@sportex/shared';
import { Button, Text, TextField } from '@sportex/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { errorMessage } from '../lib/error-message';
import { AccessPage } from './AccessCard';

export interface CodeFormProps {
  step: string;
  email: string;
  submitLabel: string;
  onSubmit: (code: string) => void;
  submitting: boolean;
  onResend: () => void;
  resending: boolean;
  resent: boolean;
  error: unknown;
  /** Called when the person types again, to clear the last error. */
  onEdit: () => void;
}

/** Figma has no frame for the emailed code, so this follows the first sign-up screen. */
export function CodeForm(props: CodeFormProps) {
  const { t } = useTranslation();
  const [code, setCode] = useState('');
  const [short, setShort] = useState(false);
  const submit = () => {
    const valid = signupCodeSchema.safeParse(code).success;
    setShort(!valid);
    if (valid) props.onSubmit(code);
  };
  return (
    <AccessPage>
      <View style={styles.page}>
        <Text variant="title" accessibilityRole="header" style={styles.center}>
          {t('code.title')}
        </Text>
        <Text color="steel" style={styles.center}>
          {props.step}
        </Text>
        <Text>{t('code.body', { email: props.email })}</Text>
        <TextField
          roomy
          label={t('fields.code')}
          placeholder="000000"
          value={code}
          onChangeText={(text) => {
            setCode(text.replace(/\D/g, ''));
            setShort(false);
            props.onEdit();
          }}
          error={
            short ? t('code.required') : props.error ? errorMessage(props.error, t) : undefined
          }
          inputMode="numeric"
          autoComplete="one-time-code"
          textContentType="oneTimeCode"
          maxLength={6}
          onSubmitEditing={submit}
        />
        <Button title={props.submitLabel} onPress={submit} loading={props.submitting} />
        <Button
          title={t('code.resend')}
          variant="link"
          size="link"
          loading={props.resending}
          onPress={() => {
            setCode('');
            setShort(false);
            props.onResend();
          }}
        />
        <Text color="steel" style={styles.center} accessibilityLiveRegion="polite">
          {props.resent ? t('code.resent') : ''}
        </Text>
      </View>
    </AccessPage>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: 30, gap: 10 },
  center: { textAlign: 'center' },
});
