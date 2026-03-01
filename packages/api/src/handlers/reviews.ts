import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { eq, desc, and } from 'drizzle-orm';
import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { getDb, documentReviews } from '@fiscaliza/db';
import { createReviewSchema, paginationSchema } from '@fiscaliza/core';
import { authenticateRequest } from '../middleware/auth.js';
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

    if (method === 'POST' && path === '/reviews') {
      return await handleCreateReview(event, user, ipAddress);
    }

    if (method === 'POST' && path === '/reviews/upload') {
      return await handleGetUploadUrl(event, user);
    }

    if (method === 'GET' && path === '/reviews') {
      return await handleListReviews(event, user);
    }

    if (method === 'GET' && path === '/reviews/{id}') {
      return await handleGetReview(event.pathParameters?.id, user);
    }

    if (method === 'GET' && path === '/reviews/{id}/download') {
      return await handleGetDownloadUrl(event.pathParameters?.id, user);
    }

    if (method === 'DELETE' && path === '/reviews/{id}') {
      return await handleDeleteReview(event.pathParameters?.id, user, ipAddress);
    }

    return error(new Error('Not found'));
  } catch (err) {
    return error(err);
  }
}

async function handleCreateReview(
  event: APIGatewayProxyEvent,
  user: { id: string },
  ipAddress: string,
): Promise<APIGatewayProxyResult> {
  const input = parseBody(event.body, createReviewSchema);
  const db = getDb();

  const s3Key = `review-uploads/${Date.now()}-${crypto.randomUUID()}.pdf`;

  const [review] = await db
    .insert(documentReviews)
    .values({
      userId: user.id,
      originalFileName: input.originalFileName,
      originalS3Key: s3Key,
    })
    .returning();

  await logAudit({
    userId: user.id,
    action: 'review_created',
    queryText: `Created review for: ${input.originalFileName}`,
    ipAddress,
  });

  return created({ review, s3Key });
}

async function handleGetUploadUrl(
  event: APIGatewayProxyEvent,
  user: { id: string },
): Promise<APIGatewayProxyResult> {
  const body = JSON.parse(event.body ?? '{}');
  const s3Key = body.s3Key;

  if (!s3Key || typeof s3Key !== 'string' || !s3Key.startsWith('review-uploads/')) {
    return error(new Error('Valid review s3Key is required'));
  }

  const command = new PutObjectCommand({
    Bucket: BUCKET,
    Key: s3Key,
    ContentType: 'application/pdf',
  });

  const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 300 });

  return success({ uploadUrl, expiresIn: 300 });
}

async function handleListReviews(
  event: APIGatewayProxyEvent,
  user: { id: string },
): Promise<APIGatewayProxyResult> {
  const { page, limit } = parseQueryParams(event.queryStringParameters, paginationSchema);
  const db = getDb();
  const offset = (page - 1) * limit;

  const reviews = await db
    .select()
    .from(documentReviews)
    .where(eq(documentReviews.userId, user.id))
    .orderBy(desc(documentReviews.createdAt))
    .limit(limit)
    .offset(offset);

  return success({ reviews, page, limit });
}

async function handleGetReview(
  reviewId: string | undefined,
  user: { id: string },
): Promise<APIGatewayProxyResult> {
  if (!reviewId) return error(new Error('Missing review ID'));
  const db = getDb();

  const [review] = await db
    .select()
    .from(documentReviews)
    .where(and(eq(documentReviews.id, reviewId), eq(documentReviews.userId, user.id)))
    .limit(1);

  if (!review) {
    return { statusCode: 404, headers: {}, body: JSON.stringify({ error: 'Review not found' }) };
  }

  return success({ review });
}

async function handleGetDownloadUrl(
  reviewId: string | undefined,
  user: { id: string },
): Promise<APIGatewayProxyResult> {
  if (!reviewId) return error(new Error('Missing review ID'));
  const db = getDb();

  const [review] = await db
    .select()
    .from(documentReviews)
    .where(and(eq(documentReviews.id, reviewId), eq(documentReviews.userId, user.id)))
    .limit(1);

  if (!review) {
    return { statusCode: 404, headers: {}, body: JSON.stringify({ error: 'Review not found' }) };
  }

  if (review.status !== 'completed' || !review.correctedS3Key) {
    return error(new Error('Corrected document is not yet available'));
  }

  const command = new GetObjectCommand({
    Bucket: BUCKET,
    Key: review.correctedS3Key,
  });

  const downloadUrl = await getSignedUrl(s3, command, { expiresIn: 600 });

  return success({ downloadUrl, expiresIn: 600, fileName: review.originalFileName.replace('.pdf', '-corrigido.pdf') });
}

async function handleDeleteReview(
  reviewId: string | undefined,
  user: { id: string },
  ipAddress: string,
): Promise<APIGatewayProxyResult> {
  if (!reviewId) return error(new Error('Missing review ID'));
  const db = getDb();

  const [review] = await db
    .select()
    .from(documentReviews)
    .where(and(eq(documentReviews.id, reviewId), eq(documentReviews.userId, user.id)))
    .limit(1);

  if (!review) {
    return { statusCode: 404, headers: {}, body: JSON.stringify({ error: 'Review not found' }) };
  }

  await db.delete(documentReviews).where(eq(documentReviews.id, reviewId));

  await logAudit({
    userId: user.id,
    action: 'review_deleted',
    queryText: `Deleted review: ${review.originalFileName}`,
    ipAddress,
  });

  return noContent();
}
