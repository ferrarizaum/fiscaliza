import type { S3Event, Context } from 'aws-lambda';
import { eq } from 'drizzle-orm';
import { getDb, documentReviews } from '@fiscaliza/db';
import { processReview } from '../services/review/processor.js';

export async function handler(event: S3Event, _context: Context): Promise<void> {
  const db = getDb();

  for (const record of event.Records) {
    const bucket = record.s3.bucket.name;
    const key = decodeURIComponent(record.s3.object.key.replace(/\+/g, ' '));

    console.log(`Processing review from s3://${bucket}/${key}`);

    const [review] = await db
      .select()
      .from(documentReviews)
      .where(eq(documentReviews.originalS3Key, key))
      .limit(1);

    if (!review) {
      console.error(`No review record found for S3 key: ${key}`);
      continue;
    }

    try {
      await processReview(review.id, bucket, key);
      console.log(`Successfully processed review ${review.id}: ${review.originalFileName}`);
    } catch (error) {
      console.error(`Failed to process review ${review.id}:`, error);
    }
  }
}
