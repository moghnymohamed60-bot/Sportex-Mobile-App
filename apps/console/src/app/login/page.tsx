'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import { loginCodeSchema, loginSchema, type SessionUser } from '@sportex/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { login, loginCode } from '@/lib/client';
import { sessionKey } from '@/lib/query-client';
import { homeOf, safeNext } from '@/lib/session';
import { Gateway } from '@/ui/Gateway';
import { Button, Failure, TextField } from '@/ui/kit';

interface Sent {
  loginId: string;
  email: string;
}

export default function Login() {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [sent, setSent] = useState<Sent | null>(null);

  function enter(user: SessionUser) {
    queryClient.clear();
    queryClient.setQueryData(sessionKey, user);
    const next = safeNext(new URLSearchParams(window.location.search).get('next'));
    router.replace(next ?? homeOf(user.role));
  }
  return (
    <Gateway title={t('login.title')}>
      {sent ? (
        <CodeForm sent={sent} onDone={enter} onBack={() => setSent(null)} />
      ) : (
        <PasswordForm onDone={enter} onCode={setSent} />
      )}
    </Gateway>
  );
}

function PasswordForm({
  onDone,
  onCode,
}: {
  onDone: (user: SessionUser) => void;
  onCode: (sent: Sent) => void;
}) {
  const { t } = useTranslation();
  const [show, setShow] = useState(false);
  const form = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });
  const { errors } = form.formState;
  const send = useMutation({
    mutationFn: login,
    onSuccess: (result) => ('user' in result ? onDone(result.user) : onCode(result)),
    onError: () => form.resetField('password'),
  });
  return (
    // `post` keeps the password out of the address if someone is faster than the page.
    <form
      className="form"
      method="post"
      noValidate
      onSubmit={form.handleSubmit((input) => send.mutate(input))}
    >
      <h2>{t('login.title')}</h2>
      <Failure
        error={send.error}
        overrides={{
          FORBIDDEN: t('login.memberAccount'),
          UNAUTHENTICATED: t('errors.AUTH_INVALID'),
        }}
      />
      <TextField
        label={t('login.email')}
        type="email"
        autoComplete="username"
        placeholder={t('login.emailPlaceholder')}
        error={errors.email && t('login.emailInvalid')}
        {...form.register('email')}
      />
      <TextField
        label={t('login.password')}
        type={show ? 'text' : 'password'}
        autoComplete="current-password"
        placeholder={t('login.passwordPlaceholder')}
        error={errors.password && t('login.passwordRequired')}
        {...form.register('password')}
      />
      <div className="split">
        <button
          type="button"
          className="button quiet"
          aria-pressed={show}
          onClick={() => setShow(!show)}
        >
          {show ? t('login.hide') : t('login.show')}
        </button>
        <Link className="link" href="/forgot-password">
          {t('login.forgot')}
        </Link>
      </div>
      <Button type="submit" className="full" busy={send.isPending}>
        {send.isPending ? t('login.checking') : t('login.submit')}
      </Button>
      <p className="small muted center">{t('login.note')}</p>
    </form>
  );
}

function CodeForm({
  sent,
  onDone,
  onBack,
}: {
  sent: Sent;
  onDone: (user: SessionUser) => void;
  onBack: () => void;
}) {
  const { t } = useTranslation();
  const field = useRef<HTMLFormElement>(null);
  const form = useForm({
    resolver: zodResolver(loginCodeSchema),
    defaultValues: { loginId: sent.loginId, code: '' },
  });
  useEffect(() => field.current?.querySelector('input')?.focus(), []);
  const send = useMutation({ mutationFn: loginCode, onSuccess: ({ user }) => onDone(user) });
  return (
    <form
      ref={field}
      className="form"
      method="post"
      noValidate
      onSubmit={form.handleSubmit((input) => send.mutate(input))}
    >
      <div>
        <h2>{t('login.codeTitle')}</h2>
        <p className="muted">{t('login.codeSent', { email: sent.email })}</p>
      </div>
      <Failure error={send.error} overrides={{ FORBIDDEN: t('login.memberAccount') }} />
      <TextField
        label={t('login.code')}
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        error={form.formState.errors.code && t('login.codeInvalid')}
        {...form.register('code')}
      />
      <Button type="submit" className="full" busy={send.isPending}>
        {send.isPending ? t('login.checking') : t('login.submit')}
      </Button>
      <Button variant="quiet" onClick={onBack}>
        {t('login.startOver')}
      </Button>
    </form>
  );
}
