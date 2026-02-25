import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { desc, eq } from 'drizzle-orm';
import { getDb, auditLogs, users } from '@fiscaliza/db';
import { paginationSchema } from '@fiscaliza/core';
import { authenticateRequest, requireRole } from '../middleware/auth.js';
import { parseQueryParams } from '../middleware/validation.js';
import { success, error } from './utils.js';

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    if (event.httpMethod === 'OPTIONS') return success({ ok: true });

    const { user } = await authenticateRequest(event);
    requireRole(user.role, 'admin');

    const { page, limit } = parseQueryParams(event.queryStringParameters, paginationSchema);
    const db = getDb();
    const offset = (page - 1) * limit;

    const logs = await db
      .select({
        id: auditLogs.id,
        userId: auditLogs.userId,
        userName: users.name,
        userEmail: users.email,
        action: auditLogs.action,
        queryText: auditLogs.queryText,
        sourcesCited: auditLogs.sourcesCited,
        ipAddress: auditLogs.ipAddress,
        timestamp: auditLogs.timestamp,
      })
      .from(auditLogs)
      .leftJoin(users, eq(auditLogs.userId, users.id))
      .orderBy(desc(auditLogs.timestamp))
      .limit(limit)
      .offset(offset);

    return success({ auditLogs: logs, page, limit });
  } catch (err) {
    return error(err);
  }
}
