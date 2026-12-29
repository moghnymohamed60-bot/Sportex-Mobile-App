import { zodResolver } from '@hookform/resolvers/zod';
import { forgotPasswordSchema } from '@sportex/shared';
import { Button, Text, TextField } from '@sportex/ui';
import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { AccessCard } from '../src/auth/AccessCard';
import { api } from '../src/auth/session';
import { errorMessage } from '../src/lib/error-message';

export default function ForgotPassword() {
  const { t } = useTranslation();
  const form = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });
  const request = useMutation({
    mutationFn: ({ email }: { email: string }) => api.auth.forgotPassword(email),
    onSuccess: () => router.push('/reset-requested'),
  });
  const submit = () => void form.handleSubmit((values) => request.mutate(values))();

  return (
    <AccessCard title={t('reset.forgotTitle')}>
      <Text style={{ fontSize: 16, lineHeight: 30 }}>{t('reset.forgotBody')}</Text>
      <Controller
        control={form.control}
        name="email"
        render={({ field, fieldState }) => (
          <TextField
            label={t('reset.email')}
            placeholder="member@example.com"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error && t('fields.emailInvalid')}
            inputMode="email"
            autoCapitalize="none"
            autoComplete="email"
            autoCorrect={false}
            returnKeyType="send"
            onSubmitEditing={submit}
          />
        )}
      />
      <View style={{ minHeight: 52, justifyContent: 'center' }}>
        {request.isError ? (
          <Text variant="caption" color="red" accessibilityRole="alert">
            {errorMessage(request.error, t)}
          </Text>
        ) : null}
      </View>
      <Button title={t('reset.send')} size="card" onPress={submit} loading={request.isPending} />
      <Button
        title={t('reset.backToLogin')}
        size="card"
        variant="secondary"
        onPress={() => router.dismissTo('/login')}
      />
    </AccessCard>
  );
}
