import type { ChunkMetadata } from '@fiscaliza/core';
import { CHUNK_SIZE, CHUNK_OVERLAP } from '@fiscaliza/core';
import type { ExtractedPage } from '../document/extraction.js';

export interface DocumentChunkInput {
  content: string;
  chunkIndex: number;
  metadata: ChunkMetadata;
  tokenCount: number;
}

const ARTICLE_PATTERN = /\b(?:Art\.?\s*\d+[\w.-]*)/i;
const SECTION_PATTERN =
  /\b(?:Se[çc][aã]o\s+[IVXLCDM]+|Cap[ií]tulo\s+[IVXLCDM]+|T[ií]tulo\s+[IVXLCDM]+)/i;
const PARAGRAPH_PATTERN = /(?:§\s*\d+[°ºª]?|Par[áa]grafo\s+[Úú]nico)/i;

function estimateTokenCount(text: string): number {
  return Math.ceil(text.length / 4);
}

function detectMetadata(text: string, pageNumber: number): ChunkMetadata {
  const metadata: ChunkMetadata = { page: pageNumber };

  const articleMatch = text.match(ARTICLE_PATTERN);
  if (articleMatch) {
    metadata.article = articleMatch[0].trim();
  }

  const sectionMatch = text.match(SECTION_PATTERN);
  if (sectionMatch) {
    metadata.section = sectionMatch[0].trim();
  }

  const paragraphMatch = text.match(PARAGRAPH_PATTERN);
  if (paragraphMatch) {
    metadata.paragraph = paragraphMatch[0].trim();
  }

  return metadata;
}

function splitByParagraphs(text: string): string[] {
  return text.split(/\n\s*\n/).filter((p) => p.trim().length > 0);
}

function splitBySentences(text: string): string[] {
  return text.split(/(?<=[.!?;:])\s+/).filter((s) => s.trim().length > 0);
}

function splitByWords(text: string): string[] {
  return text.split(/\s+/).filter((w) => w.length > 0);
}

/**
 * Recursively splits text into chunks that fit within the target token budget.
 * Tries paragraph boundaries first, then sentences, then words.
 */
function recursiveSplit(
  text: string,
  targetTokens: number,
): string[] {
  if (estimateTokenCount(text) <= targetTokens) {
    return [text.trim()].filter((t) => t.length > 0);
  }

  const paragraphs = splitByParagraphs(text);
  if (paragraphs.length > 1) {
    return mergeSmallSegments(paragraphs, targetTokens);
  }

  const sentences = splitBySentences(text);
  if (sentences.length > 1) {
    return mergeSmallSegments(sentences, targetTokens);
  }

  const words = splitByWords(text);
  return mergeSmallSegments(words, targetTokens);
}

function mergeSmallSegments(
  segments: string[],
  targetTokens: number,
): string[] {
  const merged: string[] = [];
  let current = '';

  for (const segment of segments) {
    const candidate = current ? `${current} ${segment}` : segment;

    if (estimateTokenCount(candidate) <= targetTokens) {
      current = candidate;
    } else {
      if (current.trim()) {
        merged.push(current.trim());
      }

      if (estimateTokenCount(segment) > targetTokens) {
        merged.push(...recursiveSplit(segment, targetTokens));
        current = '';
      } else {
        current = segment;
      }
    }
  }

  if (current.trim()) {
    merged.push(current.trim());
  }

  return merged;
}

function addOverlap(chunks: string[], overlapTokens: number): string[] {
  if (chunks.length <= 1) return chunks;

  const result: string[] = [chunks[0]!];

  for (let i = 1; i < chunks.length; i++) {
    const prevWords = chunks[i - 1]!.split(/\s+/);
    const overlapCharBudget = overlapTokens * 4;

    let overlapText = '';
    for (let j = prevWords.length - 1; j >= 0; j--) {
      const candidate = prevWords.slice(j).join(' ');
      if (candidate.length > overlapCharBudget) break;
      overlapText = candidate;
    }

    result.push(
      overlapText ? `${overlapText} ${chunks[i]}` : chunks[i]!,
    );
  }

  return result;
}

export function chunkText(pages: ExtractedPage[]): DocumentChunkInput[] {
  const fullSegments: { text: string; pageNumber: number }[] = [];

  for (const page of pages) {
    const paragraphs = splitByParagraphs(page.text);
    for (const paragraph of paragraphs) {
      fullSegments.push({ text: paragraph, pageNumber: page.pageNumber });
    }
  }

  const rawChunks: { text: string; pageNumber: number }[] = [];

  for (const segment of fullSegments) {
    const splits = recursiveSplit(segment.text, CHUNK_SIZE);
    for (const split of splits) {
      rawChunks.push({ text: split, pageNumber: segment.pageNumber });
    }
  }

  const textsOnly = rawChunks.map((c) => c.text);
  const withOverlap = addOverlap(textsOnly, CHUNK_OVERLAP);

  return withOverlap.map((content, index) => {
    const originPage = rawChunks[Math.min(index, rawChunks.length - 1)]!;

    return {
      content,
      chunkIndex: index,
      metadata: detectMetadata(content, originPage.pageNumber),
      tokenCount: estimateTokenCount(content),
    };
  });
}
