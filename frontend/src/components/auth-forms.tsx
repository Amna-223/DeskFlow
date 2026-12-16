'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState, useTransition, type FormEvent } from 'react';
import { loginAction, registerAction } from '@/app/actions/auth';
import { fieldErrors, loginSchema, registerSchema } from '@/lib/schemas';
import { Button, Field, FormError, Input } from './ui';

// Client boundary: these forms need state and event handlers (validation while typing, pending state).
// Validation: zod runs in the browser first (instant field errors) and AGAIN on the server in the action.

export function LoginForm() {
  const params = useSearchParams();
  const from = params.get('from') ?? undefined;
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | undefined>(
    params.get('expired') ? 'Your session expired. Please sign in again.' : undefined,
  );
  const [pending, start] = useTransition();

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const parsed = loginSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      setServerError(undefined);
      return;
    }
    setErrors({});
    setServerError(undefined);
    start(async () => {
      const result = await loginAction(parsed.data, from);
      if (result && !result.ok) {
        setErrors(result.fieldErrors ?? {});
        setServerError(result.message);
      }
    });
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4" aria-label="Log in">
      <FormError message={serverError} />
      <Field id="email" label="Email" error={errors.email}>
        {(a) => <Input {...a} name="email" type="email" autoComplete="email" placeholder="you@company.com" />}
      </Field>
      <Field id="password" label="Password" error={errors.password}>
        {(a) => <Input {...a} name="password" type="password" autoComplete="current-password" />}
      </Field>
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? 'Signing in…' : 'Log in'}
      </Button>
      <p className="text-center text-sm text-muted">
        New company?{' '}
        <Link href="/register" className="font-semibold text-primary underline">
          Create an account
        </Link>
      </p>
    </form>
  );
}

export function RegisterForm() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string>();
  const [pending, start] = useTransition();

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const parsed = registerSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      setServerError(undefined);
      return;
    }
    setErrors({});
    setServerError(undefined);
    start(async () => {
      const result = await registerAction(parsed.data);
      if (result && !result.ok) {
        setErrors(result.fieldErrors ?? {});
        setServerError(result.message);
      }
    });
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4" aria-label="Register your company">
      <FormError message={serverError} />
      <Field id="companyName" label="Company name" error={errors.companyName}>
        {(a) => <Input {...a} name="companyName" autoComplete="organization" />}
      </Field>
      <Field id="name" label="Your name" error={errors.name}>
        {(a) => <Input {...a} name="name" autoComplete="name" />}
      </Field>
      <Field id="email" label="Work email" error={errors.email}>
        {(a) => <Input {...a} name="email" type="email" autoComplete="email" />}
      </Field>
      <Field id="password" label="Password" error={errors.password} hint="At least 8 characters">
        {(a) => <Input {...a} name="password" type="password" autoComplete="new-password" />}
      </Field>
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? 'Creating…' : 'Create company'}
      </Button>
      <p className="text-center text-sm text-muted">
        Already have an account?{' '}
        <Link href="/login" className="font-semibold text-primary underline">
          Log in
        </Link>
      </p>
    </form>
  );
}
