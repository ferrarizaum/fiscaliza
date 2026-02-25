import { getDb, auditLogs } from '@fiscaliza/db';
import type { CitedSource } from '@fiscaliza/core';

interface AuditEntry {
  userId: string;
  action: string;
  queryText?: string;
  responseText?: string;
  sourcesCited?: CitedSource[];
  ipAddress?: string;
}

export async function logAudit(entry: AuditEntry): Promise<void> {
  const db = getDb();
  try {
    await db.insert(auditLogs).values({
      userId: entry.userId,
      action: entry.action,
      queryText: entry.queryText,
      responseText: entry.responseText,
      sourcesCited: entry.sourcesCited?.map((s) => ({
        documentId: s.documentId,
        lawNumber: s.lawNumber,
        article: s.article,
      })),
      ipAddress: entry.ipAddress,
    });
  } catch (error) {
    console.error('Failed to write audit log:', error);
  }
}
