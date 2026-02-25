import { describe, it, expect } from 'vitest';
import { chunkText } from '../chunker.js';

interface ExtractedPage {
  pageNumber: number;
  text: string;
}

describe('chunkText', () => {
  it('returns an empty array for empty input', () => {
    const result = chunkText([]);
    expect(result).toEqual([]);
  });

  it('produces a single chunk for short text', () => {
    const pages: ExtractedPage[] = [
      { pageNumber: 1, text: 'Uma frase curta.' },
    ];

    const result = chunkText(pages);

    expect(result).toHaveLength(1);
    expect(result[0]!.content).toBe('Uma frase curta.');
    expect(result[0]!.chunkIndex).toBe(0);
    expect(result[0]!.tokenCount).toBeGreaterThan(0);
  });

  it('splits long text into multiple chunks', () => {
    const longText = Array(600).fill('palavra').join(' ');
    const pages: ExtractedPage[] = [{ pageNumber: 1, text: longText }];

    const result = chunkText(pages);

    expect(result.length).toBeGreaterThan(1);
    result.forEach((chunk, i) => {
      expect(chunk.chunkIndex).toBe(i);
      expect(chunk.content.length).toBeGreaterThan(0);
    });
  });

  it('detects article references in metadata', () => {
    const pages: ExtractedPage[] = [
      { pageNumber: 3, text: 'Conforme disposto no Art. 123 da Lei.' },
    ];

    const result = chunkText(pages);

    expect(result).toHaveLength(1);
    expect(result[0]!.metadata.article).toMatch(/Art\.?\s*123/);
  });

  it('detects section references in metadata', () => {
    const pages: ExtractedPage[] = [
      { pageNumber: 5, text: 'De acordo com a Seção III do regulamento.' },
    ];

    const result = chunkText(pages);

    expect(result).toHaveLength(1);
    expect(result[0]!.metadata.section).toMatch(/Seção III/i);
  });

  it('detects paragraph references in metadata', () => {
    const pages: ExtractedPage[] = [
      { pageNumber: 2, text: 'O § 1º estabelece as condições gerais.' },
    ];

    const result = chunkText(pages);

    expect(result).toHaveLength(1);
    expect(result[0]!.metadata.paragraph).toMatch(/§\s*1º/);
  });

  it('adds overlap between consecutive chunks', () => {
    const paragraphs = Array.from(
      { length: 10 },
      (_, i) => `Parágrafo número ${i}. ` + 'x '.repeat(300),
    );
    const longText = paragraphs.join('\n\n');
    const pages: ExtractedPage[] = [{ pageNumber: 1, text: longText }];

    const result = chunkText(pages);

    expect(result.length).toBeGreaterThan(1);

    for (let i = 1; i < result.length; i++) {
      const prevWords = result[i - 1]!.content.split(/\s+/);
      const lastWordOfPrev = prevWords[prevWords.length - 1]!;
      expect(result[i]!.content).toContain(lastWordOfPrev);
    }
  });

  it('preserves page number in chunk metadata', () => {
    const pages: ExtractedPage[] = [
      { pageNumber: 7, text: 'Conteúdo da página sete.' },
      { pageNumber: 8, text: 'Conteúdo da página oito.' },
    ];

    const result = chunkText(pages);

    expect(result.length).toBeGreaterThanOrEqual(2);
    expect(result[0]!.metadata.page).toBe(7);
    expect(result[1]!.metadata.page).toBe(8);
  });
});
