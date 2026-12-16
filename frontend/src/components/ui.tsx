import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { PRIORITIES, STATUS_LABEL, type Priority, type Status } from '@/lib/types';

const cx = (...c: Array<string | false | undefined>) => c.filter(Boolean).join(' ');

// ---------- Button ----------
type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' | 'ghost' };
export function Button({ variant = 'primary', className, ...props }: ButtonProps) {
  const styles = {
    primary: 'bg-primary text-primary-fg hover:bg-primary-hover',
    secondary: 'border border-border bg-card text-foreground hover:bg-muted-bg',
    danger: 'bg-danger-bg text-danger hover:opacity-90',
    ghost: 'text-foreground hover:bg-muted-bg',
  }[variant];
  return (
    <button
      {...props}
      className={cx(
        'inline-flex items-center justify-center whitespace-nowrap rounded-md px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60',
        styles,
        className,
      )}
    />
  );
}

export function LinkButton({ href, children, variant = 'primary' }: { href: string; children: ReactNode; variant?: 'primary' | 'secondary' }) {
  const styles = variant === 'primary' ? 'bg-primary text-primary-fg hover:bg-primary-hover' : 'border border-border bg-card text-foreground hover:bg-muted-bg';
  return (
    <a href={href} className={cx('inline-flex items-center justify-center rounded-md px-5 py-2.5 text-sm font-semibold transition', styles)}>
      {children}
    </a>
  );
}

// ---------- Accessible form field: <label for>, aria-invalid, aria-describedby, role="alert" ----------
interface FieldProps {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: (a: { id: string; 'aria-invalid': boolean; 'aria-describedby'?: string }) => ReactNode;
}
export function Field({ id, label, error, hint, children }: FieldProps) {
  const describedBy = [error ? `${id}-error` : '', hint ? `${id}-hint` : ''].filter(Boolean).join(' ') || undefined;
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      {children({ id, 'aria-invalid': Boolean(error), 'aria-describedby': describedBy })}
      {hint && !error && (
        <p id={`${id}-hint`} className="text-xs text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

const control =
  'w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted aria-[invalid=true]:border-danger';
export const Input = (p: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={cx(control, p.className)} />;
export const Textarea = (p: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...p} className={cx(control, p.className)} />;
export const Select = (p: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={cx(control, p.className)} />;

export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <div role="alert" data-testid="form-error" className="rounded-md border border-danger bg-danger-bg px-3 py-2 text-sm text-danger">
      {message}
    </div>
  );
}

// ---------- Card ----------
export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('rounded-xl border border-border bg-card p-5 shadow-sm', className)}>{children}</div>;
}

export function StatCard({ label, value, status }: { label: string; value: number; status?: Status }) {
  return (
    <Card>
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-3xl font-bold" data-testid={status ? `stat-${status}` : 'stat-total'}>
        {value}
      </p>
    </Card>
  );
}

// ---------- Badges ----------
const STATUS_STYLE: Record<Status, string> = {
  open: 'bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-200',
  in_progress: 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
  resolved: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200',
  closed: 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200',
};
export function StatusBadge({ status }: { status: Status }) {
  return <span className={cx('inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold', STATUS_STYLE[status])}>{STATUS_LABEL[status]}</span>;
}

const PRIORITY_STYLE: Record<Priority, string> = {
  low: 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200',
  medium: 'bg-violet-100 text-violet-900 dark:bg-violet-950 dark:text-violet-200',
  high: 'bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200',
};
export function PriorityBadge({ priority }: { priority: Priority }) {
  return <span className={cx('inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize', PRIORITY_STYLE[priority])}>{priority}</span>;
}
export const priorityOptions = PRIORITIES;

// ---------- Loading skeleton ----------
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cx('animate-pulse rounded-md bg-muted-bg', className)} />;
}

export function EmptyState({ title, text }: { title: string; text?: string }) {
  return (
    <div className="rounded-xl border border-dashed border-border p-10 text-center">
      <p className="font-semibold">{title}</p>
      {text && <p className="mt-1 text-sm text-muted">{text}</p>}
    </div>
  );
}

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-bold">{title}</h1>
      {children}
    </div>
  );
}
