import { useMutation } from '@tanstack/react-query';
import { Redirect, router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { CodeForm } from '../../src/auth/CodeForm';
import { api } from '../../src/auth/session';
import { clearSignup, useSignup } from '../../src/auth/signup';

export default function SignupCode() {
  const { t } = useTranslation();
  const { membership, account } = useSignup();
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
    },
  });
  if (!membership || !account) {
    return complete.isSuccess ? null : <Redirect href="/signup" />;
  }
  return (
    <CodeForm
      step={t('signup.codeStep')}
      email={account.email}
      submitLabel={t('signup.confirm')}
      onSubmit={(code) => {
        resend.reset();
        complete.mutate({ signupId: account.signupId, code, password: account.password });
      }}
      submitting={complete.isPending}
      onResend={() => {
        complete.reset();
        resend.mutate({ ...membership, email: account.email });
      }}
      resending={resend.isPending}
      resent={resend.isSuccess}
      error={complete.error ?? resend.error}
      onEdit={() => complete.reset()}
    />
  );
}
