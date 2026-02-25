import type { APIGatewayProxyResult } from 'aws-lambda';
import { AuthError } from '../middleware/auth.js';
import { ValidationError } from '../middleware/validation.js';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGIN ?? '*',
  'Access-Control-Allow-Headers': 'Content-Type,Authorization',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
  'Content-Type': 'application/json',
};

export function success(body: unknown, statusCode = 200): APIGatewayProxyResult {
  return {
    statusCode,
    headers: CORS_HEADERS,
    body: JSON.stringify(body),
  };
}

export function created(body: unknown): APIGatewayProxyResult {
  return success(body, 201);
}

export function noContent(): APIGatewayProxyResult {
  return {
    statusCode: 204,
    headers: CORS_HEADERS,
    body: '',
  };
}

export function error(err: unknown): APIGatewayProxyResult {
  console.error('Handler error:', err);

  if (err instanceof AuthError) {
    return {
      statusCode: err.statusCode,
      headers: CORS_HEADERS,
      body: JSON.stringify({ error: err.message }),
    };
  }

  if (err instanceof ValidationError) {
    return {
      statusCode: err.statusCode,
      headers: CORS_HEADERS,
      body: JSON.stringify({ error: err.message }),
    };
  }

  return {
    statusCode: 500,
    headers: CORS_HEADERS,
    body: JSON.stringify({ error: 'Internal server error' }),
  };
}
