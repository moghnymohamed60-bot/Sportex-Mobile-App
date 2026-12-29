import { useMutation } from '@tanstack/react-query';
import { Redirect } from 'expo-router';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { CodeForm } from '../src/auth/CodeForm';
import { usePendingLogin } from '../src/auth/pending-login';
import { api, useSession } from '../src/auth/session';

/** The second step of a login with two-step verification. */
export default function LoginCode() {
  const { t } = useTranslation();
  const pending = usePendingLogin((state) => state.pending);
  const signIn = useSession((state) => state.signIn);
  useEffect(() => () => usePendingLogin.setState({ pending: null }), []);
  const confirm = useMutation({ mutationFn: api.auth.loginCode, onSuccess: signIn });
  const resend = useMutation({
    mutationFn: api.auth.login,
    onSuccess: async (result, input) => {
      // Two-step verification can be turned off on another phone in the meantime.
      if ('user' in result) await signIn(result);
      else usePendingLogin.setState({ pending: { ...input, loginId: result.loginId } });
    },
  });
  if (!pending) return confirm.isSuccess ? null : <Redirect href="/login" />;
  const { loginId, email, password } = pending;
  return (
    <CodeForm
      step={t('login.codeStep')}
      email={email}
      submitLabel={t('login.submit')}
      onSubmit={(code) => {
        resend.reset();
        confirm.mutate({ loginId, code });
      }}
      submitting={confirm.isPending}
      onResend={() => {
        confirm.reset();
        resend.mutate({ email, password });
      }}
      resending={resend.isPending}
      resent={resend.isSuccess}
      error={confirm.error ?? resend.error}
      onEdit={() => confirm.reset()}
    />
  );
}
