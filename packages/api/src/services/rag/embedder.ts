import type { LLMProvider } from '../llm/provider.js';
import type { DocumentChunkInput } from './chunker.js';

export interface DocumentChunkWithEmbedding extends DocumentChunkInput {
  embedding: number[];
}

const BATCH_SIZE = 20;
const BATCH_DELAY_MS = 200;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function generateChunkEmbeddings(
  chunks: DocumentChunkInput[],
  provider: LLMProvider,
): Promise<DocumentChunkWithEmbedding[]> {
  const results: DocumentChunkWithEmbedding[] = [];

  for (let i = 0; i < chunks.length; i += BATCH_SIZE) {
    const batch = chunks.slice(i, i + BATCH_SIZE);
    const texts = batch.map((chunk) => chunk.content);

    const embeddings = await provider.generateEmbeddings(texts);

    if (embeddings.length !== batch.length) {
      throw new Error(
        `Embedding count mismatch: expected ${batch.length}, got ${embeddings.length}`,
      );
    }

    for (let j = 0; j < batch.length; j++) {
      results.push({
        ...batch[j]!,
        embedding: embeddings[j]!,
      });
    }

    const hasMoreBatches = i + BATCH_SIZE < chunks.length;
    if (hasMoreBatches) {
      await sleep(BATCH_DELAY_MS);
    }
  }

  return results;
}
