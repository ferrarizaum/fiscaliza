import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { eq, desc, and, or, sql } from 'drizzle-orm';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { getDb, documents, documentChunks } from '@fiscaliza/db';
import { uploadDocumentSchema, paginationSchema } from '@fiscaliza/core';
import { authenticateRequest, requireRole } from '../middleware/auth.js';
import { parseBody, parseQueryParams } from '../middleware/validation.js';
import { logAudit } from '../services/audit/logger.js';
import { success, created, noContent, error } from './utils.js';

const s3 = new S3Client({});
const BUCKET = process.env.S3_BUCKET ?? '';

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    const method = event.httpMethod;
    const path = event.resource;

    if (method === 'OPTIONS') return success({ ok: true });

    const { user, ipAddress } = await authenticateRequest(event);

    if (method === 'GET' && path === '/documents') {
      return await handleListDocuments(event, user);
    }

    if (method === 'GET' && path === '/documents/{id}') {
      return await handleGetDocument(event.pathParameters?.id);
    }

    if (method === 'POST' && path === '/documents') {
      requireRole(user.role, 'admin');
      return await handleCreateDocument(event, user, ipAddress);
    }

    if (method === 'POST' && path === '/documents/upload') {
      requireRole(user.role, 'admin');
      return await handleGetUploadUrl(event);
    }

    if (method === 'DELETE' && path === '/documents/{id}') {
      requireRole(user.role, 'admin');
      return await handleDeleteDocument(event.pathParameters?.id, user, ipAddress);
    }

    return error(new Error('Not found'));
  } catch (err) {
    return error(err);
  }
}

async function handleListDocuments(
  event: APIGatewayProxyEvent,
  user: { role: string; state: string; city: string },
): Promise<APIGatewayProxyResult> {
  const { page, limit } = parseQueryParams(event.queryStringParameters, paginationSchema);
  const db = getDb();
  const offset = (page - 1) * limit;

  const scopeFilter =
    user.role === 'admin'
      ? undefined
      : or(
          eq(documents.scopeLevel, 'federal'),
          and(eq(documents.scopeLevel, 'state'), eq(documents.scopeState, user.state)),
          and(
            eq(documents.scopeLevel, 'municipal'),
            eq(documents.scopeState, user.state),
            eq(documents.scopeCity, user.city),
          ),
        );

  const baseQuery = scopeFilter
    ? db.select().from(documents).where(scopeFilter)
    : db.select().from(documents);

  const docs = await baseQuery.orderBy(desc(documents.createdAt)).limit(limit).offset(offset);

  return success({ documents: docs, page, limit });
}

async function handleGetDocument(documentId?: string): Promise<APIGatewayProxyResult> {
  if (!documentId) return error(new Error('Missing document ID'));
  const db = getDb();

  const [doc] = await db.select().from(documents).where(eq(documents.id, documentId)).limit(1);

  if (!doc) {
    return { statusCode: 404, headers: {}, body: JSON.stringify({ error: 'Document not found' }) };
  }

  return success({ document: doc });
}

async function handleCreateDocument(
  event: APIGatewayProxyEvent,
  user: { id: string },
  ipAddress: string,
): Promise<APIGatewayProxyResult> {
  const input = parseBody(event.body, uploadDocumentSchema);
  const db = getDb();

  const s3Key = `documents/${Date.now()}-${crypto.randomUUID()}.pdf`;

  const [doc] = await db
    .insert(documents)
    .values({
      title: input.title,
      description: input.description,
      s3Key,
      scopeLevel: input.scopeLevel,
      scopeState: input.scopeState,
      scopeCity: input.scopeCity,
      lawNumber: input.lawNumber,
      lawDate: input.lawDate ? new Date(input.lawDate) : undefined,
      uploadedBy: user.id,
    })
    .returning();

  await logAudit({
    userId: user.id,
    action: 'document_created',
    queryText: `Created document: ${input.title}`,
    ipAddress,
  });

  return created({ document: doc, s3Key });
}

async function handleGetUploadUrl(
  event: APIGatewayProxyEvent,
): Promise<APIGatewayProxyResult> {
  const body = JSON.parse(event.body ?? '{}');
  const s3Key = body.s3Key;

  if (!s3Key || typeof s3Key !== 'string') {
    return error(new Error('s3Key is required'));
  }

  const command = new PutObjectCommand({
    Bucket: BUCKET,
    Key: s3Key,
    ContentType: 'application/pdf',
  });

  const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 300 });

  return success({ uploadUrl, expiresIn: 300 });
}

async function handleDeleteDocument(
  documentId: string | undefined,
  user: { id: string },
  ipAddress: string,
): Promise<APIGatewayProxyResult> {
  if (!documentId) return error(new Error('Missing document ID'));
  const db = getDb();

  const [doc] = await db.select().from(documents).where(eq(documents.id, documentId)).limit(1);

  if (!doc) {
    return { statusCode: 404, headers: {}, body: JSON.stringify({ error: 'Document not found' }) };
  }

  await db.delete(documentChunks).where(eq(documentChunks.documentId, documentId));
  await db.delete(documents).where(eq(documents.id, documentId));

  await logAudit({
    userId: user.id,
    action: 'document_deleted',
    queryText: `Deleted document: ${doc.title}`,
    ipAddress,
  });

  return noContent();
}
