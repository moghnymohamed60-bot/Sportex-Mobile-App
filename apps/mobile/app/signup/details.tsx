import { zodResolver } from '@hookform/resolvers/zod';
import { ApiError, emailSchema, newPasswordSchema } from '@sportex/shared';
import { Button, Text, TextField, colors, fonts, radius } from '@sportex/ui';
import { useMutation } from '@tanstack/react-query';
import { Redirect, router } from 'expo-router';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { z } from 'zod';
import { AccessPage } from '../../src/auth/AccessCard';
import { PasswordRules } from '../../src/auth/PasswordRules';
import { api } from '../../src/auth/session';
import { useSignup } from '../../src/auth/signup';
import { longDate } from '../../src/lib/dates';
import { errorMessage } from '../../src/lib/error-message';

const schema = z
  .object({ email: emailSchema, password: newPasswordSchema, confirm: z.string() })
  .refine((value) => value.password === value.confirm, { path: ['confirm'] });

function Fact({ label, value, end }: { label: string; value: string; end?: boolean }) {
  return (
    <View style={{ flex: 1, gap: 10, alignItems: end ? 'flex-end' : 'flex-start' }}>
      <Text variant="caption" color="steel" style={{ lineHeight: 22 }}>
        {label}
      </Text>
      <Text style={{ fontFamily: fonts.semiBold, lineHeight: 26 }}>{value}</Text>
    </View>
  );
}

export default function SignupDetails() {
  const { t } = useTranslation();
  const { membership, member } = useSignup();
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '', confirm: '' },
    mode: 'onTouched',
  });
  const password = useWatch({ control: form.control, name: 'password' });
  const start = useMutation({
    mutationFn: async (values: { email: string; password: string }) => {
      if (!membership) throw new Error('No membership');
      const { signupId } = await api.signup.start({ ...membership, email: values.email });
      return { email: values.email, password: values.password, signupId };
    },
    onSuccess: (account) => {
      useSignup.setState({ account });
      router.push('/signup/code');
    },
  });
  // The answers live in memory, so a reload starts again.
  if (!membership || !member) return <Redirect href="/signup" />;

  const refusedEmail =
    start.error instanceof ApiError &&
    ['EMAIL_TAKEN', 'EMAIL_NOT_ON_RECORD'].includes(start.error.code);
  const submit = () => void form.handleSubmit((values) => start.mutate(values))();
  const reveal = { show: t('common.showPassword'), hide: t('common.hidePassword') };
  return (
    <AccessPage title={t('signup.detailsTitle')}>
      <View style={styles.page}>
        <Text color="ink" style={styles.step}>
          {t('signup.step2')}
        </Text>
        <View style={styles.member}>
          <View style={styles.row}>
            <Fact label={t('signup.fullName')} value={member.fullName} />
            <Fact label={t('fields.memberId')} value={member.membershipNo} end />
          </View>
          <View style={styles.row}>
            <Fact label={t('signup.birthDate')} value={longDate(member.birthDate)} />
            <Fact label={t('signup.age')} value={String(member.age)} end />
          </View>
          <View style={styles.row}>
            <Fact label={t('signup.memberType')} value={t(`memberType.${member.type}`)} />
          </View>
        </View>
        <Controller
          control={form.control}
          name="email"
          render={({ field, fieldState }) => (
            <TextField
              roomy
              label={t('fields.email')}
              placeholder={t('login.email')}
              value={field.value}
              onChangeText={(value) => {
                if (start.isError) start.reset();
                field.onChange(value);
              }}
              onBlur={field.onBlur}
              error={
                refusedEmail
                  ? errorMessage(start.error, t)
                  : fieldState.error && t('fields.emailInvalid')
              }
              inputMode="email"
              autoCapitalize="none"
              autoComplete="email"
              autoCorrect={false}
            />
          )}
        />
        <Controller
          control={form.control}
          name="password"
          render={({ field, fieldState }) => (
            <TextField
              roomy
              label={t('fields.password')}
              placeholder={t('password.placeholder')}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={fieldState.error && t('password.weak')}
              reveal={reveal}
              autoCapitalize="none"
              autoComplete="new-password"
            />
          )}
        />
        <Controller
          control={form.control}
          name="confirm"
          render={({ field, fieldState }) => (
            <TextField
              roomy
              label={t('password.confirm')}
              placeholder={t('password.confirmPlaceholder')}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={fieldState.error && t('password.mismatch')}
              reveal={reveal}
              autoCapitalize="none"
              autoComplete="new-password"
            />
          )}
        />
        <PasswordRules value={password} />
        {start.isError && !refusedEmail ? (
          <Text variant="caption" color="red" accessibilityRole="alert">
            {errorMessage(start.error, t)}
          </Text>
        ) : null}
        <Button
          title={t('signup.create')}
          onPress={submit}
          loading={start.isPending}
          disabled={!form.formState.isValid}
        />
      </View>
    </AccessPage>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: 30, gap: 10 },
  step: { textAlign: 'center', fontFamily: fonts.semiBold },
  member: {
    padding: 13,
    gap: 10,
    borderWidth: 1,
    borderColor: colors.blue,
    borderRadius: radius.md,
    backgroundColor: colors.tint,
  },
  row: { flexDirection: 'row', gap: 10 },
});
