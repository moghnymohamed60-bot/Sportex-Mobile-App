import { zodResolver } from '@hookform/resolvers/zod';
import { ApiError, newPasswordSchema } from '@sportex/shared';
import { Button, SuccessScreen, Text, TextField } from '@sportex/ui';
import { useMutation } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { AccessCard } from '../src/auth/AccessCard';
import { PasswordRules } from '../src/auth/PasswordRules';
import { api, useSession } from '../src/auth/session';
import { errorMessage } from '../src/lib/error-message';

const schema = z
  .object({ password: newPasswordSchema, confirm: z.string() })
  .refine((value) => value.password === value.confirm, { path: ['confirm'] });

/** Opened from the emailed link. Figma has no frame for it, so it follows the reset card. */
export default function ResetPassword() {
  const { t } = useTranslation();
  const { token } = useLocalSearchParams<{ token?: string }>();
  const signOut = useSession((state) => state.signOut);
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: { password: '', confirm: '' },
  });
  const password = useWatch({ control: form.control, name: 'password' });
  const reset = useMutation({
    mutationFn: (value: { password: string }) =>
      api.auth.resetPassword({ token: token ?? '', password: value.password }),
    onSuccess: () => signOut(),
  });
  const toLogin = () => router.replace('/login');

  if (reset.isSuccess) {
    return (
      <SuccessScreen
        title={t('reset.doneTitle')}
        subtitle={t('reset.doneBody')}
        primary={{ label: t('login.submit'), onPress: toLogin }}
      />
    );
  }
  const expired = !token || (reset.error instanceof ApiError && reset.error.code === 'NOT_FOUND');
  if (expired) {
    return (
      <AccessCard title={t('reset.expiredTitle')}>
        <Text color="steel">{t('reset.expiredBody')}</Text>
        <Button
          title={t('reset.newLink')}
          size="card"
          onPress={() => router.replace('/forgot-password')}
        />
      </AccessCard>
    );
  }

  const submit = () => void form.handleSubmit((values) => reset.mutate(values))();
  const reveal = { show: t('common.showPassword'), hide: t('common.hidePassword') };
  return (
    <AccessCard title={t('reset.newTitle')}>
      <Controller
        control={form.control}
        name="password"
        render={({ field, fieldState }) => (
          <TextField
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
            label={t('password.confirm')}
            placeholder={t('password.confirmPlaceholder')}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error && t('password.mismatch')}
            reveal={reveal}
            autoCapitalize="none"
            autoComplete="new-password"
            onSubmitEditing={submit}
          />
        )}
      />
      <PasswordRules value={password} />
      {reset.isError ? (
        <Text variant="caption" color="red" accessibilityRole="alert">
          {errorMessage(reset.error, t)}
        </Text>
      ) : null}
      <Button title={t('reset.save')} size="card" onPress={submit} loading={reset.isPending} />
    </AccessCard>
  );
}
