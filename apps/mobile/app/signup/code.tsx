import { signupCodeSchema } from '@sportex/shared';
import { Button, Text, TextField } from '@sportex/ui';
import { useMutation } from '@tanstack/react-query';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { AccessPage } from '../../src/auth/AccessCard';
import { api } from '../../src/auth/session';
import { clearSignup, useSignup } from '../../src/auth/signup';
import { errorMessage } from '../../src/lib/error-message';

/** Figma has no frame for the code, so this follows the first sign-up screen. */
export default function SignupCode() {
  const { t } = useTranslation();
  const { membership, account } = useSignup();
  const [code, setCode] = useState('');
  const [short, setShort] = useState(false);
  const complete = useMutation({
    mutationFn: api.signup.complete,
    onSuccess: () => {
      router.dismissTo('/login');
      router.push('/signup-done');
      clearSignup();
    },
  });
  const resend = useMutation({
    mutationFn: api.signup.start,
    onSuccess: ({ signupId }) => {
      if (account) useSignup.setState({ account: { ...account, signupId } });
      setCode('');
      complete.reset();
    },
  });
  if (!membership || !account) {
    return complete.isSuccess ? null : <Redirect href="/signup" />;
  }

  const submit = () => {
    const valid = signupCodeSchema.safeParse(code).success;
    setShort(!valid);
    if (valid) {
      const { signupId, password } = account;
      resend.reset();
      complete.mutate({ signupId, code, password });
    }
  };
  const failure = complete.error ?? resend.error;
  return (
    <AccessPage>
      <View style={styles.page}>
        <Text variant="title" accessibilityRole="header" style={styles.center}>
          {t('signup.codeTitle')}
        </Text>
        <Text color="steel" style={styles.center}>
          {t('signup.codeStep')}
        </Text>
        <Text>{t('signup.codeBody', { email: account.email })}</Text>
        <TextField
          roomy
          label={t('fields.code')}
          placeholder="000000"
          value={code}
          onChangeText={(text) => {
            setCode(text.replace(/\D/g, ''));
            setShort(false);
            if (complete.isError) complete.reset();
          }}
          error={short ? t('signup.codeRequired') : failure ? errorMessage(failure, t) : undefined}
          inputMode="numeric"
          autoComplete="one-time-code"
          textContentType="oneTimeCode"
          maxLength={6}
          onSubmitEditing={submit}
        />
        <Button title={t('signup.confirm')} onPress={submit} loading={complete.isPending} />
        <Button
          title={t('signup.resend')}
          variant="link"
          size="link"
          loading={resend.isPending}
          onPress={() => {
            complete.reset();
            resend.mutate({ ...membership, email: account.email });
          }}
        />
        <Text color="steel" style={styles.center} accessibilityLiveRegion="polite">
          {resend.isSuccess ? t('signup.resent') : ''}
        </Text>
      </View>
    </AccessPage>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: 30, gap: 10 },
  center: { textAlign: 'center' },
});
