'use client';
import { ApiError } from '@sportex/shared';
import type { UseQueryResult } from '@tanstack/react-query';
import Link from 'next/link';
import { Fragment, useEffect, useId, useRef, type ComponentProps, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { errorMessage } from '@/lib/error-message';
import { Icon, type IconName } from './Icon';

const cx = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(' ');

type Variant = 'primary' | 'outline' | 'lime' | 'danger' | 'quiet';
interface ButtonProps extends ComponentProps<'button'> {
  variant?: Variant;
  /** The action is running. A second press does nothing. */
  busy?: boolean;
}
export function Button({ variant = 'primary', busy, className, onClick, ...props }: ButtonProps) {
  return (
    <button
      type="button"
      {...props}
      className={cx('button', variant, className)}
      aria-busy={busy || undefined}
      onClick={busy ? (event) => event.preventDefault() : onClick}
    />
  );
}
export function ButtonLink({
  variant = 'primary',
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link {...props} className={cx('button', variant)} />;
}

export type Tone = 'grey' | 'blue' | 'lime' | 'amber' | 'red';
export const Chip = ({ tone, children }: { tone: Tone; children: ReactNode }) => (
  <span className={`chip ${tone}`}>{children}</span>
);

interface PageHeadProps {
  /** The way here, without the page itself. */
  trail: { label: string; href: string }[];
  title: string;
  /** A shorter name for the trail. */
  here?: string;
  subtitle?: ReactNode;
  children?: ReactNode;
}
export function PageHead({ trail, title, here = title, subtitle, children }: PageHeadProps) {
  const { t } = useTranslation();
  return (
    <>
      <title>{t('common.pageTitle', { title })}</title>
      <nav className="crumbs" aria-label={t('common.trail')}>
        <ol>
          {trail.map(({ label, href }) => (
            <li key={href}>
              <Link href={href}>{label}</Link>
            </li>
          ))}
          <li aria-current="page">{here}</li>
        </ol>
      </nav>
      <div className="head">
        <div>
          <h1>{title}</h1>
          {subtitle ? <p>{subtitle}</p> : null}
        </div>
        {children}
      </div>
    </>
  );
}

interface CardProps {
  title: string;
  note?: ReactNode;
  /** Beside the title. */
  aside?: ReactNode;
  children?: ReactNode;
}
export function Card({ title, note, aside, children }: CardProps) {
  const id = useId();
  return (
    <section className="card" aria-labelledby={id}>
      <div className="card-head">
        <div>
          <h2 id={id}>{title}</h2>
          {note ? <p>{note}</p> : null}
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}

interface StatProps {
  label: string;
  value: number;
  hint: string;
  icon: IconName;
  tone?: 'blue' | 'lime' | 'red' | 'amber';
  href?: string;
}
export function Stat({ label, value, hint, icon, tone = 'blue', href }: StatProps) {
  const body = (
    <>
      <span className={`tile ${tone}`}>
        <Icon name={icon} size={24} />
      </span>
      <span>
        <small>{label}</small>
        <b>{value.toLocaleString('en')}</b>
        <small>{hint}</small>
      </span>
    </>
  );
  return href ? (
    <Link className="card stat" href={href}>
      {body}
    </Link>
  ) : (
    <div className="card stat">{body}</div>
  );
}

export const Facts = ({
  items,
  tight,
}: {
  /** An empty value leaves the line out. */
  items: [label: string, value: ReactNode][];
  tight?: boolean;
}) => (
  <dl className={cx('facts', tight && 'tight')}>
    {items.map(([label, value]) =>
      value === null || value === undefined || value === '' ? null : (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ),
    )}
  </dl>
);

/** The views of one page. The current one is in the address, so it can be linked to. */
export const Switcher = ({
  label,
  items,
  current,
}: {
  label: string;
  items: { key: string; label: string; href: string; count?: number }[];
  current: string;
}) => (
  <nav className="switcher" aria-label={label}>
    {items.map((item) => (
      <Link
        key={item.key}
        href={item.href}
        aria-current={item.key === current ? 'page' : undefined}
        scroll={false}
      >
        {item.label}
        {item.count === undefined ? null : <span>{item.count}</span>}
      </Link>
    ))}
  </nav>
);

export function Table({ columns, children }: { columns: string[]; children: ReactNode }) {
  return (
    <table className="table">
      <thead>
        <tr>
          {columns.map((column, index) => (
            <th key={column || index} scope="col">
              {column || <Hidden k="common.actions" />}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>{children}</tbody>
    </table>
  );
}
function Hidden({ k }: { k: 'common.actions' }) {
  const { t } = useTranslation();
  return <span className="sr-only">{t(k)}</span>;
}

export const Empty = ({
  title,
  text,
  children,
}: {
  title: string;
  text?: string;
  children?: ReactNode;
}) => (
  <div className="empty">
    <b>{title}</b>
    {text ? <p>{text}</p> : null}
    {children}
  </div>
);

export function Loading({ rows = 3 }: { rows?: number }) {
  const { t } = useTranslation();
  return (
    <div className="loading" role="status">
      <p className="sr-only">{t('common.loading')}</p>
      {Array.from({ length: rows }, (_, index) => (
        <span key={index} />
      ))}
    </div>
  );
}

export function LoadError({ error, retry }: { error: unknown; retry: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="card" role="alert">
      <Empty title={t('common.loadFailed')} text={errorMessage(error, t)}>
        <Button variant="outline" onClick={retry}>
          <Icon name="refresh" size={18} />
          {t('common.retry')}
        </Button>
      </Empty>
    </div>
  );
}

/** Loading, a failure with a way to try again, or the page. */
export function Loaded<T>({
  query,
  rows,
  children,
}: {
  query: Pick<UseQueryResult<T>, 'data' | 'error' | 'refetch' | 'isFetching'>;
  rows?: number;
  children: (data: T) => ReactNode;
}) {
  const { t } = useTranslation();
  const { data, error, refetch, isFetching } = query;
  if (data === undefined) {
    return error && !isFetching ? (
      <LoadError error={error} retry={() => void refetch()} />
    ) : (
      <Loading rows={rows} />
    );
  }
  return (
    <Fragment>
      {error ? (
        <div className="alert amber" role="alert">
          {t('common.stale')}
          <Button variant="quiet" busy={isFetching} onClick={() => void refetch()}>
            {t('common.retry')}
          </Button>
        </div>
      ) : null}
      {children(data)}
    </Fragment>
  );
}

/** Why something did not work. `overrides` has better words for this place. */
export function Failure({
  error,
  overrides = {},
}: {
  error: unknown;
  overrides?: Partial<Record<ApiError['code'], string>>;
}) {
  const { t } = useTranslation();
  if (!error) return null;
  return (
    <p className="alert" role="alert">
      <Icon name="alert" />
      {(error instanceof ApiError && overrides[error.code]) || errorMessage(error, t)}
    </p>
  );
}

interface FieldProps {
  label: string;
  error?: string;
  hint?: string;
  /** The label is only read out, because the text above already names the field. */
  hideLabel?: boolean;
}
function Field({
  label,
  error,
  hint,
  hideLabel,
  children,
}: FieldProps & {
  children: (props: {
    id: string;
    className: string;
    'aria-invalid'?: true;
    'aria-describedby'?: string;
  }) => ReactNode;
}) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div className="field">
      <label htmlFor={id} className={hideLabel ? 'sr-only' : undefined}>
        {label}
      </label>
      {children({
        id,
        className: 'input',
        'aria-invalid': error ? true : undefined,
        'aria-describedby': note ? `${id}-note` : undefined,
      })}
      {note ? (
        <p id={`${id}-note`} className={error ? 'error' : 'hint'}>
          {note}
        </p>
      ) : null}
    </div>
  );
}
type Control<K extends 'input' | 'textarea' | 'select'> = FieldProps & ComponentProps<K>;
const take = <T extends FieldProps>({ label, error, hint, hideLabel, ...rest }: T) =>
  [{ label, error, hint, hideLabel }, rest] as const;

export function TextField(props: Control<'input'>) {
  const [field, rest] = take(props);
  return <Field {...field}>{(base) => <input {...rest} {...base} />}</Field>;
}
export function TextArea(props: Control<'textarea'>) {
  const [field, rest] = take(props);
  return <Field {...field}>{(base) => <textarea {...rest} {...base} />}</Field>;
}
export function Select(props: Control<'select'>) {
  const [field, rest] = take(props);
  return <Field {...field}>{(base) => <select {...rest} {...base} />}</Field>;
}
export function Checkbox({ label, ...props }: ComponentProps<'input'> & { label: string }) {
  return (
    <label className="check">
      <input type="checkbox" {...props} />
      {label}
    </label>
  );
}

/** Asks before something that matters. Escape and the backdrop close it. */
export function Dialog({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div>
        <h2 id={id}>{title}</h2>
        {children}
      </div>
    </dialog>
  );
}
