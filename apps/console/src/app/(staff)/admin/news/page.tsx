'use client';
import { postNewsSchema, type Announcement, type PostNewsInput } from '@sportex/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useSave } from '@/admin/use-save';
import { api } from '@/lib/client';
import { optional, schemaResolver } from '@/lib/form';
import { useFormat } from '@/lib/session';
import { Icon } from '@/ui/Icon';
import { Button, Card, Dialog, Empty, Failure, PageHead, TextArea, TextField } from '@/ui/kit';
import { Pages } from '@/ui/Pages';

type Values = Record<'title' | 'body' | 'tag' | 'eventDay' | 'eventTime' | 'eventPlace', string>;
const blank: Values = {
  title: '',
  body: '',
  tag: '',
  eventDay: '',
  eventTime: '',
  eventPlace: '',
};

export default function News() {
  const { t } = useTranslation();
  const format = useFormat();
  const queryClient = useQueryClient();
  const [removing, setRemoving] = useState<Announcement | null>(null);
  const form = useForm<Values, unknown, PostNewsInput>({
    resolver: schemaResolver<Values, PostNewsInput>(postNewsSchema, (values) => ({
      title: values.title,
      body: values.body,
      tag: optional(values.tag),
      eventDay: optional(values.eventDay),
      eventTime: optional(values.eventTime),
      eventPlace: optional(values.eventPlace),
    })),
    defaultValues: blank,
  });
  const post = useSave(
    api.admin.postNews,
    ({ told }) => t('news.posted', { count: told }),
    () => form.reset(blank),
  );
  const { errors } = form.formState;
  return (
    <>
      <PageHead
        trail={[{ label: t('admin.trail'), href: '/admin' }]}
        title={t('news.title')}
        subtitle={t('news.subtitle')}
      />
      <div className="columns main-first">
        <Card title={t('news.new')}>
          <form
            className="form"
            noValidate
            onSubmit={form.handleSubmit((input) => post.mutate(input))}
          >
            <TextField
              label={t('news.heading')}
              maxLength={150}
              error={errors.title?.message}
              {...form.register('title')}
            />
            <TextArea
              label={t('news.message')}
              rows={6}
              maxLength={5000}
              error={errors.body?.message}
              {...form.register('body')}
            />
            <TextField
              label={t('news.tag')}
              hint={t('news.tagHint')}
              maxLength={30}
              error={errors.tag?.message}
              {...form.register('tag')}
            />
            <fieldset className="box">
              <legend>{t('news.event')}</legend>
              <div className="row">
                <TextField
                  type="date"
                  label={t('news.eventDay')}
                  error={errors.eventDay?.message}
                  {...form.register('eventDay')}
                />
                <TextField
                  type="time"
                  label={t('news.eventTime')}
                  error={errors.eventTime?.message}
                  {...form.register('eventTime')}
                />
                <TextField
                  label={t('news.eventPlace')}
                  maxLength={100}
                  error={errors.eventPlace?.message}
                  {...form.register('eventPlace')}
                />
              </div>
            </fieldset>
            <Failure error={post.error} />
            <div className="actions">
              <Button type="submit" busy={post.isPending}>
                {t('news.publish')}
              </Button>
            </div>
            <p className="small muted">{t('news.audience')}</p>
          </form>
        </Card>
        <Card title={t('news.published')}>
          <Pages
            queryKey={['admin', 'news']}
            load={api.news.list}
            empty={<Empty title={t('news.none')} />}
          >
            {(items) => (
              <ul className="posted">
                {items.map((item) => (
                  <li key={item.id} className="split">
                    <span>
                      <b className="block">{item.title}</b>
                      <span className="small muted">{format.date(item.publishedAt)}</span>
                    </span>
                    <Button
                      variant="quiet"
                      className="icon-only"
                      aria-label={t('news.removeOne', { title: item.title })}
                      onClick={() => setRemoving(item)}
                    >
                      <Icon name="trash" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </Pages>
        </Card>
      </div>
      {removing ? (
        <RemoveDialog
          item={removing}
          onClose={() => {
            setRemoving(null);
            void queryClient.invalidateQueries({ queryKey: ['admin', 'news'] });
          }}
        />
      ) : null}
    </>
  );
}

function RemoveDialog({ item, onClose }: { item: Announcement; onClose: () => void }) {
  const { t } = useTranslation();
  const remove = useSave(() => api.admin.removeNews(item.id), t('news.removed'), onClose);
  return (
    <Dialog title={t('news.removeOne', { title: item.title })} onClose={onClose}>
      <p>{t('news.removeText')}</p>
      <div className="form">
        <Failure error={remove.error} />
        <div className="actions">
          <Button variant="danger" busy={remove.isPending} onClick={() => remove.mutate(undefined)}>
            {t('news.remove')}
          </Button>
          <Button variant="outline" onClick={onClose}>
            {t('common.cancel')}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
