import { sql, and, or, eq, isNull } from 'drizzle-orm';
import { getDb, documentChunks, documents } from '@fiscaliza/db';
import type { SearchResult } from '@fiscaliza/core';
import { SIMILARITY_TOP_K, SIMILARITY_THRESHOLD } from '@fiscaliza/core';
import type { LLMProvider } from '../llm/provider.js';

interface ScopeFilter {
  state: string;
  city: string;
}

export async function retrieveRelevantChunks(
  query: string,
  scope: ScopeFilter,
  provider: LLMProvider,
  topK: number = SIMILARITY_TOP_K,
  threshold: number = SIMILARITY_THRESHOLD,
): Promise<SearchResult[]> {
  const queryEmbedding = await provider.generateEmbedding(query);
  const db = getDb();

  const embeddingStr = `[${queryEmbedding.join(',')}]`;

  const results = await db.execute(sql`
    SELECT
      dc.id AS chunk_id,
      dc.document_id,
      dc.content,
      dc.metadata,
      1 - (dc.embedding <=> ${embeddingStr}::vector) AS score
    FROM document_chunks dc
    INNER JOIN documents d ON d.id = dc.document_id
    WHERE d.status = 'ready'
      AND (
        d.scope_level = 'federal'
        OR (d.scope_level = 'state' AND d.scope_state = ${scope.state})
        OR (d.scope_level = 'municipal' AND d.scope_state = ${scope.state} AND d.scope_city = ${scope.city})
      )
      AND 1 - (dc.embedding <=> ${embeddingStr}::vector) >= ${threshold}
    ORDER BY dc.embedding <=> ${embeddingStr}::vector ASC
    LIMIT ${topK}
  `);

  return (results.rows as any[]).map((row) => ({
    chunkId: row.chunk_id,
    documentId: row.document_id,
    content: row.content,
    metadata: row.metadata ?? {},
    score: parseFloat(row.score),
  }));
}
