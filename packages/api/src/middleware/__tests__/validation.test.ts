import { describe, it, expect } from 'vitest';
import { z } from 'zod';
import { parseBody, parseQueryParams, ValidationError } from '../validation.js';

describe('parseBody', () => {
  const schema = z.object({
    name: z.string(),
    age: z.number().int().positive(),
  });

  it('parses valid JSON matching the schema', () => {
    const body = JSON.stringify({ name: 'Maria', age: 30 });
    const result = parseBody(body, schema);
    expect(result).toEqual({ name: 'Maria', age: 30 });
  });

  it('throws ValidationError for invalid JSON', () => {
    expect(() => parseBody('{ not valid json }', schema)).toThrow(
      ValidationError,
    );
    expect(() => parseBody('{ not valid json }', schema)).toThrow(
      'Invalid JSON',
    );
  });

  it('throws ValidationError when body is null', () => {
    expect(() => parseBody(null, schema)).toThrow(ValidationError);
    expect(() => parseBody(null, schema)).toThrow('Request body is required');
  });

  it('throws ValidationError when schema validation fails', () => {
    const body = JSON.stringify({ name: 123, age: -5 });

    try {
      parseBody(body, schema);
      expect.unreachable('should have thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(ValidationError);
      expect((err as ValidationError).message).toContain('Validation failed');
      expect((err as ValidationError).statusCode).toBe(400);
    }
  });
});

describe('parseQueryParams', () => {
  const schema = z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().default(20),
  });

  it('parses valid query parameters', () => {
    const params = { page: '3', limit: '10' };
    const result = parseQueryParams(params, schema);
    expect(result).toEqual({ page: 3, limit: 10 });
  });

  it('uses schema defaults when params is null', () => {
    const result = parseQueryParams(null, schema);
    expect(result).toEqual({ page: 1, limit: 20 });
  });

  it('uses schema defaults for missing individual params', () => {
    const result = parseQueryParams({}, schema);
    expect(result).toEqual({ page: 1, limit: 20 });
  });

  it('throws ValidationError for invalid params', () => {
    const strictSchema = z.object({
      id: z.string().uuid(),
    });

    expect(() =>
      parseQueryParams({ id: 'not-a-uuid' }, strictSchema),
    ).toThrow(ValidationError);
  });
});
