import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { eq } from 'drizzle-orm';
import { getDb, users, conversations, messages, auditLogs } from '@fiscaliza/db';
import { updateProfileSchema } from '@fiscaliza/core';
import { authenticateRequest } from '../middleware/auth.js';
import { parseBody } from '../middleware/validation.js';
import { logAudit } from '../services/audit/logger.js';
import { success, noContent, error } from './utils.js';

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    const method = event.httpMethod;
    const path = event.resource;

    if (method === 'OPTIONS') return success({ ok: true });

    const { user, ipAddress } = await authenticateRequest(event);

    if (method === 'GET' && path === '/profile') {
      return await handleGetProfile(user.id);
    }

    if (method === 'PUT' && path === '/profile') {
      return await handleUpdateProfile(event, user.id, ipAddress);
    }

    if (method === 'GET' && path === '/profile/export') {
      return await handleExportData(user.id);
    }

    if (method === 'DELETE' && path === '/profile') {
      return await handleDeleteProfile(user.id, ipAddress);
    }

    if (method === 'POST' && path === '/profile/consent') {
      return await handleConsent(user.id, ipAddress);
    }

    return error(new Error('Not found'));
  } catch (err) {
    return error(err);
  }
}

async function handleGetProfile(userId: string): Promise<APIGatewayProxyResult> {
  const db = getDb();
  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);

  if (!user) {
    return { statusCode: 404, headers: {}, body: JSON.stringify({ error: 'User not found' }) };
  }

  return success({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      city: user.city,
      state: user.state,
      department: user.department,
      consentGiven: user.consentGiven,
      createdAt: user.createdAt,
    },
  });
}

async function handleUpdateProfile(
  event: APIGatewayProxyEvent,
  userId: string,
  ipAddress: string,
): Promise<APIGatewayProxyResult> {
  const input = parseBody(event.body, updateProfileSchema);
  const db = getDb();

  const [updated] = await db
    .update(users)
    .set({ ...input, updatedAt: new Date() })
    .where(eq(users.id, userId))
    .returning();

  await logAudit({
    userId,
    action: 'profile_updated',
    queryText: JSON.stringify(input),
    ipAddress,
  });

  return success({ user: updated });
}

async function handleExportData(userId: string): Promise<APIGatewayProxyResult> {
  const db = getDb();

  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);

  const userConversations = await db
    .select()
    .from(conversations)
    .where(eq(conversations.userId, userId));

  const userAuditLogs = await db
    .select()
    .from(auditLogs)
    .where(eq(auditLogs.userId, userId));

  return success({
    exportDate: new Date().toISOString(),
    user,
    conversations: userConversations,
    auditLogs: userAuditLogs,
  });
}

async function handleDeleteProfile(
  userId: string,
  ipAddress: string,
): Promise<APIGatewayProxyResult> {
  const db = getDb();

  await logAudit({
    userId,
    action: 'profile_deletion_requested',
    ipAddress,
  });

  await db.delete(conversations).where(eq(conversations.userId, userId));
  await db.delete(auditLogs).where(eq(auditLogs.userId, userId));
  await db.delete(users).where(eq(users.id, userId));

  return noContent();
}

async function handleConsent(
  userId: string,
  ipAddress: string,
): Promise<APIGatewayProxyResult> {
  const db = getDb();

  await db
    .update(users)
    .set({ consentGiven: new Date(), updatedAt: new Date() })
    .where(eq(users.id, userId));

  await logAudit({
    userId,
    action: 'consent_given',
    ipAddress,
  });

  return success({ consentGiven: true });
}
