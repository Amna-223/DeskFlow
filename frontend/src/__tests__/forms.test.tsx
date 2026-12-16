import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LoginForm, RegisterForm } from '@/components/auth-forms';
import { loginAction, registerAction } from '@/app/actions/auth';
import { loginSchema, registerSchema, ticketSchema, commentSchema } from '@/lib/schemas';

jest.mock('@/app/actions/auth', () => ({ loginAction: jest.fn(), registerAction: jest.fn() }));
jest.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams() }));
jest.mock('next/link', () => ({ __esModule: true, default: ({ children, href }: { children: React.ReactNode; href: string }) => <a href={href}>{children}</a> }));

const login = loginAction as jest.Mock;
const register = registerAction as jest.Mock;

beforeEach(() => jest.clearAllMocks());

describe('form validation: login', () => {
  it('shows field-level errors for an empty form and does not call the server', async () => {
    render(<LoginForm />);
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
    expect(await screen.findByText('Email is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true');
    expect(login).not.toHaveBeenCalled();
  });

  it('rejects an invalid email address', async () => {
    render(<LoginForm />);
    await userEvent.type(screen.getByLabelText('Email'), 'not-an-email');
    await userEvent.type(screen.getByLabelText('Password'), 'secret');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
    expect(await screen.findByText('Enter a valid email address')).toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();
  });

  it('shows the server error inline when the backend refuses the login', async () => {
    login.mockResolvedValue({ ok: false, message: 'Invalid email or password' });
    render(<LoginForm />);
    await userEvent.type(screen.getByLabelText('Email'), 'customer1@acme.test');
    await userEvent.type(screen.getByLabelText('Password'), 'wrong-password');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
    expect(login).toHaveBeenCalledWith({ email: 'customer1@acme.test', password: 'wrong-password' }, undefined);
  });
});

describe('form validation: register', () => {
  it('requires 8 characters for the password and a company name', async () => {
    render(<RegisterForm />);
    await userEvent.type(screen.getByLabelText('Company name'), 'A');
    await userEvent.type(screen.getByLabelText('Your name'), 'Amna');
    await userEvent.type(screen.getByLabelText('Work email'), 'amna@itech.test');
    await userEvent.type(screen.getByLabelText('Password'), 'short');
    await userEvent.click(screen.getByRole('button', { name: 'Create company' }));
    expect(await screen.findByText('Company name must be at least 2 characters')).toBeInTheDocument();
    expect(screen.getByText('Password must be at least 8 characters')).toBeInTheDocument();
    expect(register).not.toHaveBeenCalled();
  });

  it('shows a field error coming from the server (email already used)', async () => {
    register.mockResolvedValue({ ok: false, message: 'Email is already registered', fieldErrors: { email: 'Email is already registered' } });
    render(<RegisterForm />);
    await userEvent.type(screen.getByLabelText('Company name'), 'Itech');
    await userEvent.type(screen.getByLabelText('Your name'), 'Amna');
    await userEvent.type(screen.getByLabelText('Work email'), 'admin@acme.test');
    await userEvent.type(screen.getByLabelText('Password'), 'Password123!');
    await userEvent.click(screen.getByRole('button', { name: 'Create company' }));
    await waitFor(() => expect(screen.getAllByText('Email is already registered').length).toBeGreaterThan(0));
  });
});

describe('zod schemas', () => {
  it('login, register, ticket and comment rules', () => {
    expect(loginSchema.safeParse({ email: 'a@b.co', password: 'x' }).success).toBe(true);
    expect(registerSchema.safeParse({ companyName: 'Itech', name: 'Amna', email: 'a@b.co', password: '12345678' }).success).toBe(true);
    expect(ticketSchema.safeParse({ title: 'ab', description: 'long enough', priority: 'high' }).success).toBe(false);
    expect(ticketSchema.safeParse({ title: 'Printer', description: 'long enough', priority: 'urgent' }).success).toBe(false);
    expect(commentSchema.safeParse({ body: '   ' }).success).toBe(false);
  });
});
