'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import { newPasswordSchema } from '@sportex/shared';
import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { api } from '@/lib/client';
import { Gateway } from '@/ui/Gateway';
import { Button, Failure, TextField } from '@/ui/kit';

const schema = z
  .object({ password: newPasswordSchema, repeat: z.string() })
  .refine(({ password, repeat }) => password === repeat, { path: ['repeat'] });

export default function ResetPassword() {
  const { t } = useTranslation();
  const [token, setToken] = useState<string | null>(null);
  useEffect(() => {
    const found = new URLSearchParams(window.location.search).get('token');
    if (!found) return;
    // The token is a key to the account, so it leaves the address and the history.
    window.history.replaceState(null, '', '/reset-password');
    setToken(found);
  }, []);
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: { password: '', repeat: '' },
  });
  const { errors } = form.formState;
  const save = useMutation({
    mutationFn: (password: string) => api.auth.resetPassword({ token: token ?? '', password }),
  });
  if (save.isSuccess) {
    return (
      <Gateway title={t('reset.newTitle')}>
        <div className="panel form" role="status">
          <h2>{t('reset.doneTitle')}</h2>
          <p>{t('reset.done')}</p>
          <Link className="button" href="/login">
            {t('login.submit')}
          </Link>
        </div>
      </Gateway>
    );
  }
  return (
    <Gateway title={t('reset.newTitle')}>
      <form
        className="form"
        method="post"
        noValidate
        onSubmit={form.handleSubmit(({ password }) => save.mutate(password))}
      >
        <h2>{t('reset.newTitle')}</h2>
        <Failure error={save.error} overrides={{ NOT_FOUND: t('reset.expired') }} />
        <TextField
          label={t('reset.new')}
          type="password"
          autoComplete="new-password"
          hint={t('reset.rules')}
          error={errors.password && t('reset.rules')}
          {...form.register('password')}
        />
        <TextField
          label={t('reset.repeat')}
          type="password"
          autoComplete="new-password"
          error={errors.repeat && t('reset.different')}
          {...form.register('repeat')}
        />
        <Button type="submit" className="full" busy={save.isPending}>
          {t('reset.save')}
        </Button>
        <Link className="link" href="/forgot-password">
          {t('reset.again')}
        </Link>
      </form>
    </Gateway>
  );
}
