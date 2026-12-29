import { zodResolver } from '@hookform/resolvers/zod';
import { changePasswordSchema } from '@sportex/shared';
import { Button, Card, SuccessScreen, Text, TextField, space } from '@sportex/ui';
import { useMutation } from '@tanstack/react-query';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { PasswordRules } from '../../src/auth/PasswordRules';
import { useSession } from '../../src/auth/session';
import { errorMessage } from '../../src/lib/error-message';
import { confirmed } from '../../src/lib/feedback';
import { Screen, goBack } from '../../src/ui/Screen';

const schema = changePasswordSchema
  .extend({ confirm: changePasswordSchema.shape.currentPassword })
  .refine((value) => value.password === value.confirm, { path: ['confirm'] });

const fields = [
  { name: 'currentPassword', label: 'changePassword.current', error: 'fields.passwordRequired' },
  { name: 'password', label: 'reset.newTitle', error: 'password.weak' },
  { name: 'confirm', label: 'password.confirm', error: 'password.mismatch' },
] as const;

/** Figma has no frame for it, so it follows the reset card. */
export default function ChangePassword() {
  const { t } = useTranslation();
  const changePassword = useSession((state) => state.changePassword);
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: { currentPassword: '', password: '', confirm: '' },
  });
  const password = useWatch({ control: form.control, name: 'password' });
  const change = useMutation({ mutationFn: changePassword, onSuccess: () => confirmed() });
  const submit = () =>
    void form.handleSubmit(({ currentPassword, password: next }) =>
      change.mutate({ currentPassword, password: next }),
    )();

  if (change.isSuccess) {
    return (
      <SuccessScreen
        title={t('reset.doneTitle')}
        subtitle={t('changePassword.done')}
        primary={{ label: t('common.done'), onPress: goBack }}
      />
    );
  }
  return (
    <Screen title={t('changePassword.title')}>
      <Card style={{ gap: space.md }}>
        {fields.map(({ name, label, error }) => (
          <Controller
            key={name}
            control={form.control}
            name={name}
            render={({ field, fieldState }) => (
              <TextField
                label={t(label)}
                value={field.value}
                onChangeText={(value) => {
                  field.onChange(value);
                  if (change.isError) change.reset();
                }}
                onBlur={field.onBlur}
                error={fieldState.error && t(error)}
                reveal={{ show: t('common.showPassword'), hide: t('common.hidePassword') }}
                autoCapitalize="none"
                autoComplete={name === 'currentPassword' ? 'current-password' : 'new-password'}
              />
            )}
          />
        ))}
        <PasswordRules value={password} />
        {change.isError ? (
          <Text variant="caption" color="red" accessibilityRole="alert">
            {errorMessage(change.error, t)}
          </Text>
        ) : null}
        <Button title={t('reset.save')} onPress={submit} loading={change.isPending} />
      </Card>
    </Screen>
  );
}
