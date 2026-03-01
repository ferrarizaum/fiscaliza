import { eq } from 'drizzle-orm';
import { getDb, documentReviews } from '@fiscaliza/db';
import type { ReviewReport, LLMMessage } from '@fiscaliza/core';
import { REVIEW_SYSTEM_PROMPT, SIMILARITY_TOP_K, SIMILARITY_THRESHOLD } from '@fiscaliza/core';
import { createLLMProvider } from '../llm/provider.js';
import { extractTextFromPdf } from '../document/extraction.js';
import { retrieveRelevantChunks } from '../rag/retriever.js';
import { generateCorrectedPdf } from './pdf-generator.js';

const BUCKET = process.env.S3_BUCKET ?? '';

export async function processReview(
  reviewId: string,
  s3Bucket: string,
  s3Key: string,
): Promise<void> {
  const db = getDb();
  const provider = createLLMProvider();

  try {
    await updateStatus(reviewId, 'extracting');
    const pages = await extractTextFromPdf(s3Bucket, s3Key);

    if (pages.length === 0) {
      throw new Error('Nenhum texto extraído do documento');
    }

    await db
      .update(documentReviews)
      .set({ pageCount: pages.length })
      .where(eq(documentReviews.id, reviewId));

    const fullText = pages.map((p) => p.text).join('\n\n');

    await updateStatus(reviewId, 'reviewing');

    const textPreview = fullText.slice(0, 2000);
    let legalContext = 'Nenhum contexto legislativo disponível.';

    try {
      const chunks = await retrieveRelevantChunks(
        textPreview,
        { state: '', city: '' },
        provider,
        SIMILARITY_TOP_K,
        SIMILARITY_THRESHOLD * 0.9,
      );

      if (chunks.length > 0) {
        legalContext = chunks
          .map((c, i) => {
            const meta = [];
            if (c.metadata.article) meta.push(c.metadata.article);
            if (c.metadata.section) meta.push(c.metadata.section);
            if (c.metadata.page) meta.push(`Pág. ${c.metadata.page}`);
            const metaStr = meta.length > 0 ? ` (${meta.join(', ')})` : '';
            return `[Legislação ${i + 1}]${metaStr}:\n${c.content}`;
          })
          .join('\n\n---\n\n');
      }
    } catch {
      // RAG search may fail if no documents are indexed yet — proceed without context
    }

    const prompt = REVIEW_SYSTEM_PROMPT
      .replace('{documentText}', fullText)
      .replace('{legalContext}', legalContext);

    const messages: LLMMessage[] = [
      { role: 'system', content: prompt },
      { role: 'user', content: 'Por favor, revise o documento acima e retorne o JSON conforme especificado.' },
    ];

    const response = await provider.generateCompletion(messages, {
      temperature: 0.1,
      maxTokens: 8000,
    });

    const report = parseReviewResponse(response.content);

    await updateStatus(reviewId, 'generating_pdf');

    const correctedS3Key = s3Key.replace('review-uploads/', 'review-corrected/').replace('.pdf', '-corrigido.pdf');

    await generateCorrectedPdf(report.correctedFullText, BUCKET, correctedS3Key);

    await db
      .update(documentReviews)
      .set({
        status: 'completed',
        reviewReport: report as any,
        correctedS3Key,
        completedAt: new Date(),
      })
      .where(eq(documentReviews.id, reviewId));
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro desconhecido no processamento';

    await db
      .update(documentReviews)
      .set({ status: 'error', errorMessage: message })
      .where(eq(documentReviews.id, reviewId))
      .catch(() => {});

    throw err;
  }
}

async function updateStatus(
  reviewId: string,
  status: 'extracting' | 'reviewing' | 'generating_pdf',
): Promise<void> {
  const db = getDb();
  await db
    .update(documentReviews)
    .set({ status })
    .where(eq(documentReviews.id, reviewId));
}

function parseReviewResponse(raw: string): ReviewReport {
  const jsonMatch = raw.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error('LLM response did not contain valid JSON');
  }

  const parsed = JSON.parse(jsonMatch[0]);

  return {
    summary: parsed.summary ?? 'Revisão concluída.',
    correctedFullText: parsed.correctedFullText ?? '',
    totalIssues: parsed.totalIssues ?? 0,
    issues: Array.isArray(parsed.issues) ? parsed.issues : [],
    legalReferences: Array.isArray(parsed.legalReferences) ? parsed.legalReferences : [],
  };
}
