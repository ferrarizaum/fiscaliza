import { eq } from 'drizzle-orm';
import { getDb, documents } from '@fiscaliza/db';
import type { LLMMessage, LLMResponse, CitedSource, SearchResult } from '@fiscaliza/core';
import { SYSTEM_PROMPT, LEGAL_DISCLAIMER, NO_CONTEXT_RESPONSE } from '@fiscaliza/core';
import type { LLMProvider } from '../llm/provider.js';

interface GenerateAnswerResult {
  content: string;
  sources: CitedSource[];
  usage?: { inputTokens: number; outputTokens: number };
}

function buildContext(results: SearchResult[]): string {
  return results
    .map((r, i) => {
      const meta = [];
      if (r.metadata.article) meta.push(r.metadata.article);
      if (r.metadata.section) meta.push(r.metadata.section);
      if (r.metadata.paragraph) meta.push(r.metadata.paragraph);
      if (r.metadata.page) meta.push(`Pág. ${r.metadata.page}`);
      const metaStr = meta.length > 0 ? ` (${meta.join(', ')})` : '';
      return `[Documento ${i + 1}]${metaStr}:\n${r.content}`;
    })
    .join('\n\n---\n\n');
}

export async function generateAnswer(
  question: string,
  searchResults: SearchResult[],
  provider: LLMProvider,
  conversationHistory: LLMMessage[] = [],
): Promise<GenerateAnswerResult> {
  if (searchResults.length === 0) {
    return {
      content: `${NO_CONTEXT_RESPONSE}\n\n_${LEGAL_DISCLAIMER}_`,
      sources: [],
    };
  }

  const context = buildContext(searchResults);
  const systemMessage = SYSTEM_PROMPT.replace('{context}', context).replace('{question}', question);

  const messages: LLMMessage[] = [
    { role: 'system', content: systemMessage },
    ...conversationHistory,
    { role: 'user', content: question },
  ];

  const response = await provider.generateCompletion(messages, {
    temperature: 0.1,
    maxTokens: 2000,
  });

  const db = getDb();
  const docIds = [...new Set(searchResults.map((r) => r.documentId))];
  const docRecords = await Promise.all(
    docIds.map(async (id) => {
      const result = await db.select().from(documents).where(eq(documents.id, id)).limit(1);
      return result[0];
    }),
  );

  const docMap = new Map(docRecords.filter(Boolean).map((d) => [d!.id, d!]));

  const sources: CitedSource[] = searchResults.map((r) => {
    const doc = docMap.get(r.documentId);
    return {
      documentId: r.documentId,
      documentTitle: doc?.title ?? 'Documento desconhecido',
      chunkId: r.chunkId,
      lawNumber: doc?.lawNumber ?? undefined,
      article: r.metadata.article,
      paragraph: r.metadata.paragraph,
      excerpt: r.content.slice(0, 200) + (r.content.length > 200 ? '...' : ''),
    };
  });

  const contentWithDisclaimer = `${response.content}\n\n---\n_${LEGAL_DISCLAIMER}_`;

  return {
    content: contentWithDisclaimer,
    sources,
    usage: response.usage,
  };
}
