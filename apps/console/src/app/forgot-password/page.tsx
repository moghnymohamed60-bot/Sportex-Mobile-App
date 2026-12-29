'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import { forgotPasswordSchema } from '@sportex/shared';
import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { api } from '@/lib/client';
import { Gateway } from '@/ui/Gateway';
import { Button, Failure, TextField } from '@/ui/kit';

export default function ForgotPassword() {
  const { t } = useTranslation();
  const form = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });
  const send = useMutation({ mutationFn: api.auth.forgotPassword });
  const back = (
    <Link className="link" href="/login">
      {t('reset.back')}
    </Link>
  );
  return (
    <Gateway title={t('reset.title')}>
      {send.isSuccess ? (
        <div className="panel form" role="status">
          <h2>{t('reset.sentTitle')}</h2>
          <p>{t('reset.sent', { email: send.variables })}</p>
          <p className="muted">{t('reset.sentNote')}</p>
          {back}
        </div>
      ) : (
        <form
          className="form"
          method="post"
          noValidate
          onSubmit={form.handleSubmit(({ email }) => send.mutate(email))}
        >
          <div>
            <h2>{t('reset.title')}</h2>
            <p className="muted">{t('reset.intro')}</p>
          </div>
          <Failure error={send.error} />
          <TextField
            label={t('login.email')}
            type="email"
            autoComplete="username"
            placeholder={t('login.emailPlaceholder')}
            error={form.formState.errors.email && t('login.emailInvalid')}
            {...form.register('email')}
          />
          <Button type="submit" className="full" busy={send.isPending}>
            {t('reset.send')}
          </Button>
          {back}
        </form>
      )}
    </Gateway>
  );
}
