// One error shape used everywhere in the frontend. The backend always answers with
// { error: { code, message, details?, correlationId } } and we convert it to ApiError.
export interface FieldIssue {
  field: string;
  message: string;
}

export class ApiError extends Error {
  status: number;
  code: string;
  fieldErrors: Record<string, string>;
  correlationId?: string;

  constructor(status: number, code: string, message: string, fieldErrors: Record<string, string> = {}, correlationId?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
    this.correlationId = correlationId;
  }
}

type RawError = { error?: { code?: string; message?: string; details?: unknown; correlationId?: string } };

export function fieldErrorsFrom(details: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (Array.isArray(details)) {
    for (const d of details as Array<{ field?: string; message?: string }>) {
      if (d?.field && d.message && !out[d.field]) out[d.field] = d.message;
    }
  }
  return out;
}

export function toApiError(status: number, body: unknown): ApiError {
  const e = (body as RawError)?.error;
  return new ApiError(
    status,
    e?.code ?? 'UNKNOWN_ERROR',
    e?.message ?? 'Something went wrong. Please try again.',
    fieldErrorsFrom(e?.details),
    e?.correlationId,
  );
}
