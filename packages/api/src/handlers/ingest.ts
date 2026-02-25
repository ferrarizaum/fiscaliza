import type { S3Event, Context } from 'aws-lambda';
import { ingestDocument } from '../services/document/ingestion.js';
import { eq } from 'drizzle-orm';
import { getDb, documents } from '@fiscaliza/db';

export async function handler(event: S3Event, _context: Context): Promise<void> {
  const db = getDb();

  for (const record of event.Records) {
    const bucket = record.s3.bucket.name;
    const key = decodeURIComponent(record.s3.object.key.replace(/\+/g, ' '));

    console.log(`Processing document from s3://${bucket}/${key}`);

    const [doc] = await db
      .select()
      .from(documents)
      .where(eq(documents.s3Key, key))
      .limit(1);

    if (!doc) {
      console.error(`No document record found for S3 key: ${key}`);
      continue;
    }

    try {
      await ingestDocument(doc.id, bucket, key);
      console.log(`Successfully ingested document ${doc.id}: ${doc.title}`);
    } catch (error) {
      console.error(`Failed to ingest document ${doc.id}:`, error);
    }
  }
}
