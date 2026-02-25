import type { APIGatewayProxyEvent } from 'aws-lambda';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { eq } from 'drizzle-orm';
import { getDb, users } from '@fiscaliza/db';
import type { UserRole } from '@fiscaliza/core';

interface AuthenticatedUser {
  id: string;
  cognitoSub: string;
  email: string;
  name: string;
  role: UserRole;
  city: string;
  state: string;
  department?: string | null;
}

interface AuthResult {
  user: AuthenticatedUser;
  ipAddress: string;
}

const COGNITO_REGION = process.env.AWS_REGION ?? 'us-east-1';
const COGNITO_USER_POOL_ID = process.env.COGNITO_USER_POOL_ID ?? '';
const issuer = `https://cognito-idp.${COGNITO_REGION}.amazonaws.com/${COGNITO_USER_POOL_ID}`;
const jwksUrl = `${issuer}/.well-known/jwks.json`;

let jwks: ReturnType<typeof createRemoteJWKSet> | null = null;

function getJwks() {
  if (!jwks) {
    jwks = createRemoteJWKSet(new URL(jwksUrl));
  }
  return jwks;
}

export async function authenticateRequest(event: APIGatewayProxyEvent): Promise<AuthResult> {
  const authHeader = event.headers['Authorization'] ?? event.headers['authorization'];
  if (!authHeader) {
    throw new AuthError('Missing Authorization header', 401);
  }

  const token = authHeader.replace(/^Bearer\s+/i, '');

  try {
    const { payload } = await jwtVerify(token, getJwks(), {
      issuer,
      audience: process.env.COGNITO_CLIENT_ID,
    });

    const cognitoSub = payload.sub;
    if (!cognitoSub) {
      throw new AuthError('Invalid token: missing sub claim', 401);
    }

    const db = getDb();
    const [user] = await db.select().from(users).where(eq(users.cognitoSub, cognitoSub)).limit(1);

    if (!user) {
      throw new AuthError('User not found. Please complete profile setup.', 403);
    }

    const ipAddress =
      event.requestContext.identity?.sourceIp ??
      event.headers['X-Forwarded-For']?.split(',')[0]?.trim() ??
      'unknown';

    return {
      user: {
        id: user.id,
        cognitoSub: user.cognitoSub,
        email: user.email,
        name: user.name,
        role: user.role,
        city: user.city,
        state: user.state,
        department: user.department,
      },
      ipAddress,
    };
  } catch (error) {
    if (error instanceof AuthError) throw error;
    throw new AuthError('Invalid or expired token', 401);
  }
}

export function requireRole(userRole: UserRole, ...allowedRoles: UserRole[]): void {
  if (!allowedRoles.includes(userRole)) {
    throw new AuthError('Insufficient permissions', 403);
  }
}

export class AuthError extends Error {
  constructor(
    message: string,
    public statusCode: number,
  ) {
    super(message);
    this.name = 'AuthError';
  }
}
