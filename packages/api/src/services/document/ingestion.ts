import { eq } from 'drizzle-orm';
import { getDb, documents, documentChunks } from '@fiscaliza/db';
import { createLLMProvider } from '../llm/provider.js';
import { extractTextFromPdf } from './extraction.js';
import { chunkText } from '../rag/chunker.js';
import { generateChunkEmbeddings } from '../rag/embedder.js';

export async function ingestDocument(
  documentId: string,
  s3Bucket: string,
  s3Key: string,
): Promise<void> {
  const db = getDb();

  try {
    await db
      .update(documents)
      .set({ status: 'processing' })
      .where(eq(documents.id, documentId));

    const pages = await extractTextFromPdf(s3Bucket, s3Key);

    if (pages.length === 0) {
      throw new Error('No text extracted from document');
    }

    await db
      .update(documents)
      .set({ pageCount: pages.length })
      .where(eq(documents.id, documentId));

    const chunks = chunkText(pages);

    if (chunks.length === 0) {
      throw new Error('No chunks generated from extracted text');
    }

    const provider = createLLMProvider();
    const chunksWithEmbeddings = await generateChunkEmbeddings(chunks, provider);

    const rows = chunksWithEmbeddings.map((chunk) => ({
      documentId,
      chunkIndex: chunk.chunkIndex,
      content: chunk.content,
      embedding: chunk.embedding,
      metadata: chunk.metadata,
      tokenCount: chunk.tokenCount,
    }));

    const INSERT_BATCH_SIZE = 100;
    for (let i = 0; i < rows.length; i += INSERT_BATCH_SIZE) {
      const batch = rows.slice(i, i + INSERT_BATCH_SIZE);
      await db.insert(documentChunks).values(batch);
    }

    await db
      .update(documents)
      .set({ status: 'ready' })
      .where(eq(documents.id, documentId));
  } catch (error) {
    await db
      .update(documents)
      .set({ status: 'error' })
      .where(eq(documents.id, documentId))
      .catch(() => {
        /* swallow — don't mask original error */
      });

    throw error;
  }
}
