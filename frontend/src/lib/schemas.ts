import { z } from 'zod';
import { PRIORITIES } from './types';

// Client-side AND server-side validation use the same schemas.
export const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const registerSchema = z.object({
  companyName: z.string().trim().min(2, 'Company name must be at least 2 characters').max(100, 'Company name is too long'),
  name: z.string().trim().min(2, 'Your name must be at least 2 characters').max(100, 'Name is too long'),
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128, 'Password is too long'),
});

export const ticketSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(200, 'Title is too long (max 200)'),
  description: z.string().trim().min(3, 'Description must be at least 3 characters').max(5000, 'Description is too long'),
  priority: z.enum(PRIORITIES),
});

export const commentSchema = z.object({
  body: z.string().trim().min(1, 'Write a comment first').max(5000, 'Comment is too long'),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type TicketInput = z.infer<typeof ticketSchema>;

// Turns a zod error into { fieldName: firstMessage }
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? 'form');
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
