import type { ZodSchema } from 'zod';

export function parseBody<T>(body: string | null, schema: ZodSchema<T>): T {
  if (!body) {
    throw new ValidationError('Request body is required');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(body);
  } catch {
    throw new ValidationError('Invalid JSON in request body');
  }

  const result = schema.safeParse(parsed);
  if (!result.success) {
    const messages = result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`);
    throw new ValidationError(`Validation failed: ${messages.join('; ')}`);
  }

  return result.data;
}

export function parseQueryParams<T>(
  params: Record<string, string | undefined> | null,
  schema: ZodSchema<T>,
): T {
  const result = schema.safeParse(params ?? {});
  if (!result.success) {
    const messages = result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`);
    throw new ValidationError(`Invalid query parameters: ${messages.join('; ')}`);
  }
  return result.data;
}

export class ValidationError extends Error {
  public statusCode = 400;

  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}
